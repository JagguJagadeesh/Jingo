# Jingo — Architecture Overview

This document describes the request flows, AI layer, database schema, progress calculations, and privacy model. It is the single source of truth for how the pieces connect.

## High-level data flow

```
┌─────────────┐     ┌──────────────────┐     ┌──────────────────┐
│   Browser   │────▶│  Next.js Server  │────▶│  AI Provider     │
│  (React)    │     │  (API Routes)    │     │  (OpenAI/Anthropic/│
│             │     │                  │     │   Gemini/Ollama)  │
│ - localStorage    │ - SQLite (WAL)   │     │                   │
│   (AiConfig)      │ - Never logs keys│     │ - Receives key    │
│ - Speech API      │ - Redacts errors │     │   per request     │
└─────────────┘     └──────────────────┘     └──────────────────┘
```

- **No authentication** — single-user, localhost only.
- **AI key** lives only in browser `localStorage` (`jingo.aiConfig.v1`), sent per request to local API routes, used to call the provider, never written to SQLite, files, or logs.
- **Provider errors** are redacted (`redact()` in `src/lib/ai/providers.ts`) before surfacing to the client.

## Main flows

### 1. Test AI connection (`POST /api/ai/test`)

```
Client → POST { aiConfig } → Server
  ├─ validate with Zod (AiConfigSchema)
  ├─ normalizeAiConfig (server-config.ts)
  ├─ testAiConnection (providers.ts) → tiny structured call
  └─ returns { ok: true, message }
```

### 2. Start a conversation (`POST /api/sessions`)

```
Client → POST { mode, level, topic, aiConfig? } → Server
  ├─ validate with Zod (CreateSessionSchema)
  ├─ createSession (db.ts) → INSERT session row
  ├─ if adaptive: getFocusContext() from progress.ts
  ├─ if aiConfig provided:
  │   ├─ generateOpening (coach.ts) → structured AI call
  │   └─ on failure: canned opening + warning
  ├─ addMessage (db.ts) → INSERT assistant message (opening + suggestedReplies)
  └─ returns { session, messages, warning? }
```

**Canned openings** (per mode, used when no AI config or AI fails):
- Free talk: "Hi! I'm ready for our conversation. What would you like to talk about today?"
- Roleplay: in-character first line for the scenario (7 built-in scenarios)
- Guided: topic-specific opening question
- Adaptive: "Let's have a relaxed conversation. How has your day been so far?"

### 3. One chat turn (`POST /api/chat/turn`)

```
Client → POST { sessionId, content, aiConfig } → Server
  ├─ validate with Zod (TurnRequestSchema)
  ├─ load session, check not ended
  ├─ getMessages(sessionId).slice(-20) → last 20 messages
  ├─ if adaptive: getFocusContext()
  ├─ generateTurn (coach.ts) → structured AI call with:
  │   ├─ system prompt (mode + level + topic + focusContext)
  │   ├─ conversation history (last 18 for prompt)
  │   └─ learner's latest message
  │   └─ returns { reply, correction?, hintTelugu?, newWords[], suggestedReplies[] }
  ├─ addTurnMessages (db.ts) → atomic BEGIN IMMEDIATE:
  │   ├─ check session still open
  │   ├─ INSERT user message
  │   ├─ INSERT assistant message
  │   ├─ upsert newWords into vocabulary (case-insensitive term, times_seen++)
  │   └─ COMMIT
  └─ returns { userMessage, assistantMessage }
```

**If AI call fails**: no DB writes, client restores draft, shows error.

### 4. Hint (`POST /api/chat/hint`)

```
Client → POST { sessionId, aiConfig } → Server
  ├─ validate, check session exists, not ended, has assistant message
  ├─ generateHint (coach.ts) → structured AI call (last 12 messages)
  └─ returns { hintTelugu: "short English nudge" }
```

Not persisted. Talk screen shows in dismissible gold callout until next turn.

### 5. End & review (`POST /api/sessions/[id]/end`)

```
Client → POST { aiConfig?, durationSeconds? } → Server
  ├─ validate, load session
  ├─ if already ended → return session unchanged (idempotent)
  ├─ duration = provided || elapsed since startedAt (capped 4h)
  ├─ fallbackSummary(messages) → base recap
  ├─ if aiConfig AND has user turns:
  │   ├─ generateSummary (coach.ts) → AI review
  │   └─ on failure: keep fallback, warning = error message
  ├─ endSession (db.ts) → UPDATE endedAt, duration, summary_json, rating_json
  └─ returns { session, warning? }
```

**Fallback summary** (when AI unavailable or no user turns):
- Counts user turns, corrections by category
- Simple recap: "You took N speaking turns... The AI review was not available..."
- Strengths: ["You kept practicing by speaking English."]
- Focus areas: top 2 correction categories or generic "Keep the conversation going..."
- Rating: `null`

### 6. Progress and export

- `GET /api/progress` → `getProgressData()` (force-dynamic, computes from SQLite)
- `GET /api/export` → JSON backup with `Content-Disposition: attachment`, no AI config/key

### 7. Session detail

- `GET /api/sessions/[id]` → `{ session, messages }` (oldest first)
- Unfinished sessions can be finished via same end endpoint
- `DELETE /api/sessions/[id]` → cascades messages, keeps vocabulary

## Error handling and fallbacks

| Failure | Behaviour |
| --- | --- |
| Invalid request body | 400 `{ error }` with first Zod message |
| Missing model, required key, or malformed base URL | 400 from `generateJson` (e.g. "Add your OpenAI API key in Settings.") |
| Provider 401/403, 404, 429, 5xx | Friendly mapped message, status 502 (429 kept as 429) |
| Timeout / unreachable / unknown | 504 "timed out" or 502 "Could not reach the AI provider…" / redacted detail |
| Invalid JSON or schema after 2 attempts | 502 "The AI returned an unexpected response shape. Please try again." |
| Missing/invalid base URL | 400 with base-URL validation message |
| Opening generation fails | Session still created with canned opening + `warning` |
| Turn generation fails | 4xx/5xx; no DB writes; UI restores draft and shows error |
| Hint fails | Error shown; conversation unaffected |
| Summary/rating generation fails | `fallbackSummary()` recap, `rating: null`, `warning` set; session ends normally |
| Unexpected server error | Generic 500 message; details not sent to client |

`handleRouteError()` in `src/lib/http.ts` maps `AiError` → its own status/message, `ZodError` → 400, everything else → 500.

## AI Layer

### Provider adapters (`src/lib/ai/providers.ts`)

| Provider | API format | Key required | Notes |
| --- | --- | --- | --- |
| OpenAI | OpenAI-compatible `/chat/completions` | Yes | Standard |
| OpenRouter | OpenAI-compatible `/chat/completions` | Yes | Adds `HTTP-Referer`, `X-Title` headers |
| Custom | OpenAI-compatible `/chat/completions` | No | Base URL must be set |
| Ollama | OpenAI-compatible `/chat/completions` | No | Default `http://localhost:11434/v1` |
| Anthropic | `/messages` | Yes | Uses `x-api-key`, `anthropic-version` |
| Gemini | `/models/{model}:generateContent` | Yes | Uses `x-goog-api-key` |

**Shared behaviour**:
- 60s timeout (`AbortSignal.timeout`)
- 1 retry on schema validation failure (re-prompts with error context)
- `redact()` strips API keys and common key prefixes from error messages
- `parseJsonObject()` extracts JSON from markdown fences / extra text

### Structured output schemas (`src/lib/ai/schemas.ts`)

All AI responses are validated with Zod:

- **OpeningSchema**: `{ reply, suggestedReplies[] }`
- **TurnSchema**: `{ reply, correction?, hintTelugu?, newWords[], suggestedReplies[] }` (max 3 each)
- **HintSchema**: `{ hintTelugu }`
- **SummarySchema**: `{ summary, strengths[], focusAreas[], rating? }`
- **RatingSchema**: `{ grammar, vocabulary, fluency, task (1-5), estimatedLevel (A1-C1), comment }`
- **TestSchema**: `{ ok?, message? }`

### Prompts (`src/lib/ai/prompts.ts`)

Each prompt builds a system message with:
- Learner level guidance (beginner/intermediate/advanced)
- Mode-specific instructions (free/roleplay/guided/adaptive)
- For adaptive: focus context from `getFocusContext()` (recent error categories, example corrections, target words, estimated level)
- Strict JSON output rules (no markdown, exact shape)

**Key prompt rules**:
- Reply in English only; Telugu **only** in `newWords[].meaningTelugu`
- 1–3 short sentences, end with one question (except roleplay statements)
- Correction: only learner's latest message; null if already natural
- New words: 0–2 useful words from reply, with Telugu meaning
- Suggested replies: 2–3 short natural options matched to level/mode
- Hint: only when learner asks or is stuck; simple English

### Coach orchestration (`src/lib/ai/coach.ts`)

- `requestStructured()` — calls provider with 1 retry on schema failure
- `generateOpening()` / `generateTurn()` / `generateHint()` / `generateSummary()` — build system+prompt, call `requestStructured`, map/validate result
- `fallbackSummary()` — deterministic recap from messages (no AI)

## Database (`src/lib/db.ts`)

**File**: `data/jingo.db` (or `JINGO_DB_PATH`, legacy `MAATALU_DB_PATH` fallback with one-time migration from `data/maatalu.db`)

**Engine**: `node:sqlite` `DatabaseSync` in WAL mode (`PRAGMA journal_mode = WAL`), singleton on `globalThis.__jingoDb`.

### Schema

```sql
CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  mode TEXT NOT NULL,
  level TEXT NOT NULL,
  topic TEXT NOT NULL,
  started_at TEXT NOT NULL,
  ended_at TEXT,
  duration_seconds INTEGER,
  summary_json TEXT,
  rating_json TEXT
);

CREATE TABLE messages (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  correction_json TEXT,
  new_words_json TEXT,
  hint_telugu TEXT,
  suggested_replies_json TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX idx_messages_session ON messages(session_id, created_at);
CREATE INDEX idx_sessions_started ON sessions(started_at);

CREATE TABLE vocabulary (
  id TEXT PRIMARY KEY,
  term TEXT NOT NULL COLLATE NOCASE UNIQUE,
  meaning_telugu TEXT NOT NULL,
  example TEXT NOT NULL DEFAULT '',
  source_session_id TEXT,
  created_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  times_seen INTEGER NOT NULL DEFAULT 1
);
```

### Key functions

- `createSession({mode, level, topic})` → INSERT, return Session
- `getSession(id)`, `getMessages(sessionId)`, `getAllSessions()`, `getAllMessages()`, `getAllVocabulary()`
- `addMessage({sessionId, role, content, correction?, newWords?, hintTelugu?, suggestedReplies?})` → INSERT + upsert vocabulary
- `addTurnMessages(sessionId, userContent, assistant)` → atomic transaction, returns null if session ended mid-flight
- `endSession(id, {durationSeconds, summary, rating})` → UPDATE (only if not already ended)
- `deleteSession(id)` → DELETE (cascade messages)

### Vocabulary upsert

- Case-insensitive unique on `term` (`COLLATE NOCASE UNIQUE`)
- On conflict: update meaning, example (if new one non-empty), last_seen_at, `times_seen++`
- Deduplicates within a single turn by lowercased term

## Progress Calculations (`src/lib/progress.ts`)

All numbers are **deterministic** — computed from stored messages/session metadata, never from AI.

### Totals

| Metric | Formula |
| --- | --- |
| sessions | Practice sessions (≥1 user turn) |
| completedSessions | Sessions with `endedAt` not null |
| minutes | Sum of `durationSeconds` / 60, ceiling |
| turns | Count of user messages |
| words | Sum of `wordsIn(userContent)` (regex `/[A-Za-z]+(?:'[A-Za-z]+)?/g`) |
| corrections | Count of assistant messages with `correction` |
| correctionsPer100 | `(corrections / words) * 100` (1 decimal) |
| vocabulary | Count of vocabulary rows |
| practiceDays | Distinct days (local date) with ≥1 user turn |

### Streaks

- **Current**: consecutive days ending today or yesterday with practice
- **Longest**: maximum consecutive days ever

### Activity (14 days)

14 entries oldest→newest ending today. Each: `{ date, label (weekday short), minutes, sessions }`. Days with no practice show 0.

### Skills (from last 10 rated sessions)

| Skill | Formula |
| --- | --- |
| grammar | Average of `rating.grammar` (1 decimal) |
| vocabulary | Average of `rating.vocabulary` |
| fluency | Average of `rating.fluency` |
| task | Average of `rating.task` |
| overall | Average of `(grammar+vocab+fluency+task)/4` across sessions |
| estimatedLevel | `estimatedLevel` from most recent rated session |
| ratedSessions | Count of sessions with rating (max 10) |

`skills` is `null` when no rated sessions.

### Errors (recurring mistakes)

Group corrections by `category`, count occurrences, keep latest `Correction` per category. Sort by count desc, then label.

### Vocabulary (for Progress UI)

All vocabulary rows, newest `last_seen_at` first, capped at 100. Shows term + example (Telugu meaning hidden on Progress, shown only in chat bubbles).

### Recent Sessions (for Progress UI)

Practice sessions, newest first, capped at 10. Includes `messageCount`, `turnCount`, `correctionCount`.

### Focus Context (for Adaptive mode)

`getFocusContext()` returns a string like:
```
"Current estimated level: B1. Recent correction categories to revisit: Tense (3) — e.g. "I go" -> "I went"; Articles (2). Words to recycle naturally: commute, deadline, schedule."
```
Returns `undefined` when no practice yet.

## Security and privacy model

- **No accounts, no cookies/sessions, no analytics** — everything on localhost.
- **Only persistent storage**: SQLite file + browser `localStorage`.
- **Speech**: Uses browser Web Speech API. Chrome/Edge may use their online recognition service (browser behaviour, not this app's). When browser supports on-device recognition and language pack installed ("Use offline voice"), Jingo runs recognition locally with `processLocally = true`.
- **`data/jingo.db` never contains API keys**. Backups never contain API keys.
- **Server routes** receive the key in the request body; they must **never log request bodies or headers**.
- **Provider error text** is redacted and truncated before surfacing.
- **Do not expose the server to the internet** without adding authentication and proper secret storage.

## Deliberate limitations / non-goals

- Turn-based, non-streaming chat; one AI call per learner turn.
- Voice depends on browser support; pronunciation is not scored.
- No spaced-repetition scheduling, pronunciation assessment, multi-user support, cloud sync, or gamified paths/XP/badges.
- The level estimate is a practice aid from a simple rubric on recent sessions, not a certification.
- Single user, single device, local-first by design.

## Conventions

- **Next 16 route params are promises**: `context: { params: Promise<{ id: string }> }` then `const { id } = await context.params`.
- All API validation uses Zod `safeParse`; return `errorResponse(issue, 400)`.
- Wrap handlers in `try/catch` with `handleRouteError(error)` so `AiError`/`ZodError` messages survive and everything else is sanitised to generic 500.
- Use `apiFetch<T>()` on the client (adds JSON header, `cache: "no-store"`, extracts `{ error }` messages).
- Routes that read SQLite export `dynamic = "force-dynamic"`.
- `src/lib/db.ts` opens `data/jingo.db` once per process via `globalThis` singleton in WAL mode.
- `localStorage` config/voice keys also migrate from `maatalu.*` to `jingo.*`.
- Talk messages are never streamed; one request returns the full assistant message.
- `TalkScreen` shows hint from `/api/chat/hint` separately from stored `message.hintTelugu` callouts. `notice` is cleared after a successful turn.
- Speech: recognition appends final transcripts to the draft; synthesis has an Auto-speak toggle. Browsers without the Web Speech API simply disable voice.
- `data/` and `.next/` are gitignored; never commit a database, keys, or test exports.
- Windows/PowerShell is the primary dev environment; the app itself is OS-agnostic.