---

title: "Architecture"
description: "Request flows, AI layer, database, progress calculations"
---

# Architecture Overview

This document describes the request flows, AI layer, database schema, progress calculations, and privacy model.

## High-Level Data Flow

```
┌─────────────┐     ┌──────────────────┐     ┌──────────────────┐
│   Browser   │────▶│  Next.js Server  │────▶│  AI Provider     │
│  (React)    │     │  (API Routes)    │     │  (OpenAI/Anthro- │
│             │     │                  │     │   pic/Gemini/    │
│ - localStorage    │ - SQLite (WAL)   │     │   Ollama)        │
│   (AiConfig)      │ - Never logs keys│     │                   │
│ - Speech API      │ - Redacts errors │     │ - Receives key   │
└─────────────┘     └──────────────────┘     │   per request    │
                                             └──────────────────┘
```

- **No authentication** — single-user, localhost only
- **AI key** lives only in browser `localStorage` (`jingo.aiConfig.v1`), sent per request to local API routes, used to call the provider, never written to SQLite, files, or logs
- **Provider errors** are redacted before surfacing to the client

## Main Flows

### 1. Test AI Connection (`POST /api/ai/test`)

```
Client → POST { aiConfig } → Server
  ├─ validate with Zod (AiConfigSchema)
  ├─ normalizeAiConfig (ai-config.ts)
  ├─ testAiConnection (providers.ts) → tiny structured call
  └─ returns { ok: true, message }
```

### 2. Start a Conversation (`POST /api/sessions`)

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

### 3. One Chat Turn (`POST /api/chat/turn`)

```
Client → POST { sessionId, content, aiConfig } → Server
  ├─ validate with Zod (TurnRequestSchema)
  ├─ load session, check not ended
  ├─ getRecentMessages(sessionId, 20) → last 20 messages
  ├─ if adaptive: getFocusContext()
  ├─ generateTurn (coach.ts) → structured AI call
  ├─ addTurnMessages (db.ts) → atomic transaction:
  │   ├─ check session still open
  │   ├─ INSERT user message
  │   ├─ INSERT assistant message
  │   ├─ upsert newWords into vocabulary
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

### 5. End & Review (`POST /api/sessions/[id]/end`)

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

### 6. Progress and Export

- `GET /api/progress` → `getProgressData()` (force-dynamic, computes from SQLite)
- `GET /api/export` → JSON backup with `Content-Disposition: attachment`, no AI config/key

### 7. Session Detail

- `GET /api/sessions/[id]` → `{ session, messages }` (oldest first)
- Unfinished sessions can be finished via same end endpoint
- `DELETE /api/sessions/[id]` → cascades messages, keeps vocabulary

## Error Handling

| Failure                       | Behaviour                                            |
| ----------------------------- | ---------------------------------------------------- |
| Invalid request body          | 400 `{ error }` with first Zod message               |
| Missing model/key/base URL    | 400 from `generateJson`                              |
| Provider 401/403/404/429/5xx  | Friendly mapped message, 502 (429 kept)              |
| Timeout / unreachable         | 504 "timed out" or 502 with redacted detail          |
| Invalid JSON after 2 attempts | 502 "unexpected response shape"                      |
| Opening generation fails      | Session created with canned opening + `warning`      |
| Turn generation fails         | 4xx/5xx; no DB writes; UI restores draft             |
| Hint fails                    | Error shown; conversation unaffected                 |
| Summary fails                 | `fallbackSummary()` recap, `rating: null`, `warning` |

## AI Layer

### Provider Adapters (`src/shared/lib/ai/providers.ts`)

| Provider   | API Format                            | Key Required | Notes                                 |
| ---------- | ------------------------------------- | ------------ | ------------------------------------- |
| OpenAI     | OpenAI-compatible `/chat/completions` | Yes          | Standard                              |
| OpenRouter | OpenAI-compatible `/chat/completions` | Yes          | Adds referer/title headers            |
| Custom     | OpenAI-compatible `/chat/completions` | No           | Base URL must be set                  |
| Ollama     | OpenAI-compatible `/chat/completions` | No           | Default `http://localhost:11434/v1`   |
| Anthropic  | `/messages`                           | Yes          | Uses `x-api-key`, `anthropic-version` |
| Gemini     | `/models/{model}:generateContent`     | Yes          | Uses `x-goog-api-key`                 |

**Shared behaviour**: 60s timeout, 1 retry on schema failure, key redaction, JSON extraction from markdown.

### Structured Output Schemas (`src/shared/lib/ai/schemas.ts`)

All AI responses validated with Zod:

- **OpeningSchema**: `{ reply, suggestedReplies[] }`
- **TurnSchema**: `{ reply, correction?, hintTelugu?, newWords[], suggestedReplies[] }` (max 3 each)
- **HintSchema**: `{ hintTelugu }`
- **SummarySchema**: `{ summary, strengths[], focusAreas[], rating? }`
- **RatingSchema**: `{ grammar, vocabulary, fluency, task (1-5), estimatedLevel (A1-C1), comment }`
- **TestSchema**: `{ ok?, message? }`

### Coach Orchestration (`src/shared/lib/ai/coach.ts`)

- `requestStructured()` — calls provider with 1 retry on schema failure
- `generateOpening()` / `generateTurn()` / `generateHint()` / `generateSummary()` — build system+prompt, validate result
- `fallbackSummary()` — deterministic recap from messages (no AI)

## Database (`src/shared/lib/db.ts`)

**File**: `data/jingo.db` (or `JINGO_DB_PATH`)

**Engine**: `node:sqlite` `DatabaseSync` in WAL mode, singleton on `globalThis.__jingoDb`.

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

### Key Functions

- `createSession({mode, level, topic})` → INSERT, return Session
- `getSession(id)`, `getMessages(sessionId)`, `getRecentMessages(sessionId, limit)`, `getAllSessions()`, `getAllMessages()`, `getAllVocabulary()`
- `addMessage({sessionId, role, content, correction?, newWords?, hintTelugu?, suggestedReplies?})` → INSERT + upsert vocabulary
- `addTurnMessages(sessionId, userContent, assistant)` → atomic transaction, returns null if session ended mid-flight
- `endSession(id, {durationSeconds, summary, rating})` → UPDATE (only if not already ended)
- `deleteSession(id)` → DELETE (cascade messages)

### Vocabulary Upsert

- Case-insensitive unique on `term` (`COLLATE NOCASE UNIQUE`)
- On conflict: update meaning, example (if new one non-empty), last_seen_at, `times_seen++`
- Deduplicates within a single turn by lowercased term

## Progress Calculations (`src/features/progress/lib/progress.ts`)

All numbers are **deterministic** — computed from stored messages/session metadata, never from AI.

### Totals

| Metric            | Formula                                                             |
| ----------------- | ------------------------------------------------------------------- |
| sessions          | Practice sessions (≥1 user turn)                                    |
| completedSessions | Sessions with `endedAt` not null                                    |
| minutes           | Sum of `durationSeconds` / 60, ceiling                              |
| turns             | Count of user messages                                              |
| words             | Sum of `wordsIn(userContent)` (regex `/[A-Za-z]+(?:'[A-Za-z]+)?/g`) |
| corrections       | Count of assistant messages with `correction`                       |
| correctionsPer100 | `(corrections / words) * 100` (1 decimal)                           |
| vocabulary        | Count of vocabulary rows                                            |
| practiceDays      | Distinct local dates with ≥1 user turn                              |

### Streaks

- **Current**: consecutive days ending today or yesterday with practice
- **Longest**: maximum consecutive days ever

### Activity (14 days)

14 entries oldest→newest ending today. Each: `{ date, label (weekday short), minutes, sessions }`. Days with no practice show 0.

### Skills (from last 10 rated sessions)

| Skill          | Formula                                                     |
| -------------- | ----------------------------------------------------------- |
| grammar        | Average of `rating.grammar` (1 decimal)                     |
| vocabulary     | Average of `rating.vocabulary`                              |
| fluency        | Average of `rating.fluency`                                 |
| task           | Average of `rating.task`                                    |
| overall        | Average of `(grammar+vocab+fluency+task)/4` across sessions |
| estimatedLevel | `estimatedLevel` from most recent rated session             |
| ratedSessions  | Count of sessions with rating (max 10)                      |

`skills` is `null` when no rated sessions.

### Errors (Recurring Mistakes)

Group corrections by `category`, count occurrences, keep latest `Correction` per category. Sort by count desc, then label.

### Focus Context (for Adaptive Mode)

`getFocusContext()` uses small targeted queries (user-message count, latest rating, corrections, recent vocabulary) — deliberately **not** `getProgressData()` — because it runs on every adaptive chat turn. It returns a string like:

```
"Current estimated level: B1. Recent correction categories to revisit: Tense (3) — e.g. "I go" -> "I went"; Articles (2). Words to recycle naturally: commute, deadline, schedule."
```

## Security & Privacy

- No accounts, no cookies/sessions, no analytics — everything on localhost
- Only persistent storage: SQLite file + browser `localStorage`
- Speech uses browser Web Speech API (Chrome/Edge may use cloud recognition)
- `data/jingo.db` never contains API keys; backups never contain keys
- Server routes receive key in request body; never log request bodies/headers
- Provider error text redacted and truncated before surfacing
- Do not expose to internet without authentication and proper secret storage

## Next Steps

<NextSteps>
  <NextStep href="/docs/api-reference" title="API Reference" description="Complete endpoint documentation with request/response shapes" />
  <NextStep href="/docs/design-system" title="Design System" description="Light HUD tokens, components, and UI patterns" />
</NextSteps>
