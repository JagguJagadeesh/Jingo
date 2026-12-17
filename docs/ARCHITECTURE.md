# Architecture

Jingo is a local-first, single-user Next.js 16 App Router app. The browser owns the AI configuration; the Next.js server owns SQLite and makes all outbound provider calls. There is no separate backend service, no auth layer, and no cloud storage.

## System at a glance

```text
┌──────────────────────────── Browser ────────────────────────────┐
│  React client components ("use client")                        │
│                                                                 │
│  localStorage["jingo.aiConfig.v1"]  ← provider/model/key/url  │
│  Web Speech API (recognition + synthesis) via use-speech.ts     │
│                                                                 │
│  TalkScreen ── ProgressScreen ── SessionDetailScreen ── Settings│
└───────────────┬─────────────────────────────────────────────────┘
                │ fetch /api/*  (JSON; aiConfig sent per request)
┌───────────────▼──────────── Next.js server (Node 24) ───────────┐
│  Route handlers  src/app/api/**/route.ts                        │
│    ├─ zod-validate input → errorResponse(400)                   │
│    ├─ lib/ai/coach.ts  → prompts + schemas + retry              │
│    │     └─ lib/ai/providers.ts → fetch to provider             │
│    ├─ lib/db.ts        → node:sqlite (data/jingo.db, WAL)       │
│    └─ lib/progress.ts  → deterministic aggregations             │
│  lib/http.ts: handleRouteError() sanitises errors               │
└───────────────┬─────────────────────────────────────────────────┘
                │ HTTPS (or localhost for Ollama/custom)
        ┌───────▼────────┐
        │ AI provider    │  OpenAI-compatible / Anthropic / Gemini
        └────────────────┘
```

**Trust boundary:** the API key crosses from browser to the local server on every AI request and is forwarded to the provider. It is never written to disk or logged, and provider error text is redacted before it reaches the client. The app is intended for localhost/private use only.

## Key design decisions

| Decision | Why |
| --- | --- |
| Built-in `node:sqlite` (`DatabaseSync`) | No native module build; works on Node 24; one file DB. |
| Direct `fetch` adapters instead of an AI SDK | Only three wire formats to support; keeps dependencies small and behaviour transparent. |
| Structured JSON with Zod validation + one retry | Chat UI needs reliable fields (correction, new words, suggestions) alongside free text. |
| JSON columns for corrections/summary/rating | Flexible shape; no joins needed for these read-mostly blobs. |
| Progress computed from raw rows | Deterministic, auditable, and unaffected by AI arithmetic mistakes. |
| AI config in `localStorage` only | Key never touches the DB; easy "remove saved settings". |
| Server-side route handlers rather than server actions | Clear API contracts, easy to test with curl/scripts, client-only key handling. |

## Runtime pieces

### Client config (`src/lib/client-config.ts`)

- `CONFIG_KEY = "jingo.aiConfig.v1"` in `localStorage`, with one-time migration from the legacy `maatalu.aiConfig.v1` key.
- `loadAiConfig()`, `saveAiConfig()`, `clearAiConfig()`, `normalizeConfig()`, `configIsUsable()`.
- `configIsUsable` requires a model, a base URL (explicit or preset default), and a key only when the preset has `requiresKey: true` (OpenAI, Anthropic, Gemini, OpenRouter). Custom and Ollama may have an empty key.
- `server-config.ts` repeats trimming/base-URL defaulting on the server (`normalizeAiConfig`). `providers.ts` rejects missing, malformed, or non-http(s) base URLs with a `400` `AiError` before any fetch.

### AI layer (`src/lib/ai/`)

- **`presets.ts`** — provider presets (`openai`, `anthropic`, `gemini`, `openrouter`, `custom`, `ollama`) with label, description, default base URL, example model list, key requirement, key hint; mode/level/category labels; roleplay and guided topic lists; `topicForMode()`; `defaultAiConfig`.
- **`schemas.ts`** — `AiConfigSchema`, `CorrectionSchema`, `NewWordSchema`, `TurnSchema`, `OpeningSchema`, `HintSchema`, `RatingSchema`, `SummarySchema`, `TestSchema`. Normalising transforms cap lists (`newWords` ≤ 3, `suggestedReplies` ≤ 3, strengths/focusAreas ≤ 4) and coerce rating scores to integers 1–5; `estimatedLevel` is extracted from any string (`A1|A2|B1|B2|C1`, default `A2`).
- **`prompts.ts`** — `buildOpeningSystem/Prompt`, `buildTurnSystem/Prompt`, `buildHintSystem/Prompt`, `buildSummarySystem/Prompt`, `buildTestSystem/Prompt`. Level guidance (beginner/intermediate/advanced) and mode guidance (free/roleplay/guided/adaptive) are embedded in the system prompts. Free talk is learner-led, roleplay maps each built-in scenario to learner/coach roles and stays in character, guided stays on the selected topic, and Smart practice injects `focusContext` (estimated level, top corrections with examples, words to recycle) and adapts difficulty to the estimated level when available. Hints and correction explanations are English; only `newWords[].meaningTelugu` is Telugu, and legacy field names are kept for compatibility.
- **`providers.ts`**
  - `generateJson(config, { system, prompt, maxTokens })` validates model/key, picks an adapter, wraps failures in `AiError`.
  - Adapters: `callOpenAiCompatible` (`POST {baseUrl}/chat/completions`, Bearer key if present; OpenRouter also sends `HTTP-Referer` and `X-Title`), `callAnthropic` (`POST {baseUrl}/messages`, `x-api-key`, `anthropic-version: 2023-06-01`), `callGemini` (`POST {baseUrl}/models/{model}:generateContent`, `x-goog-api-key`).
  - 60s timeout via `AbortSignal.timeout`.
  - `providerErrorMessage` maps 401/403, 429, 404, 5xx to friendly messages; other errors include redacted detail. `redact()` strips the actual key and common key-shaped tokens (`sk-`, `AIza`, `gsk-`, `xai-`, `or-`) and truncates to 500 chars.
  - `parseJsonObject` tolerates code fences and leading/trailing prose by slicing first `{` to last `}`.
  - `testAiConnection(config)` makes a tiny JSON call and returns a success message.
- **`coach.ts`**
  - `requestStructured(config, schema, input)` tries up to **2** attempts (second prompt appends a "return only valid JSON" reminder). A Zod/JSON-shape failure after both attempts becomes `AiError(..., 502)`.
  - `generateOpening` → `{ reply, suggestedReplies }` (`maxTokens` 350).
  - `generateTurn` → `{ reply, correction, hintTelugu, newWords, suggestedReplies }` (`maxTokens` 900). Uses last 18 history messages (route passes last 20 from DB). Drops a correction when `original` equals `corrected` case-insensitively.
  - `generateHint` → `hintTelugu` (English text; legacy field name) (`maxTokens` 250) using last 12 messages.
  - `generateSummary` → `{ summary, rating | null }` (`maxTokens` 900); if there are no user messages, returns `fallbackSummary`.
  - `fallbackSummary(messages)` — if there are user turns, saves a plain recap ("You took N speaking turn(s)…"), generic strength, focus areas derived from top correction categories, and `rating: null`; with zero user turns, a "not enough conversation" recap and `rating: null`.

### Database (`src/lib/db.ts`)

`DatabaseSync` from `node:sqlite`, opened once per process (cached on `globalThis.__jingoDb` because Next dev reloads modules), WAL mode, `synchronous = NORMAL`, `busy_timeout = 5000`, foreign keys ON.

Path: `process.env.JINGO_DB_PATH || process.env.MAATALU_DB_PATH || path.join(process.cwd(), "data", "jingo.db")`. `data/` is created if missing. When no env variable is set and `data/jingo.db` does not exist yet, an existing legacy `data/maatalu.db` (plus `-wal`/`-shm` sidecars) is moved to `data/jingo.db` on first open.

```sql
sessions (
  id TEXT PRIMARY KEY,
  mode TEXT NOT NULL,              -- free | roleplay | guided | adaptive
  level TEXT NOT NULL,             -- beginner | intermediate | advanced
  topic TEXT NOT NULL,
  started_at TEXT NOT NULL,        -- ISO 8601
  ended_at TEXT,
  duration_seconds INTEGER,
  summary_json TEXT,               -- SessionSummary | null
  rating_json TEXT                 -- SessionRating | null
)

messages (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  role TEXT NOT NULL,              -- user | assistant
  content TEXT NOT NULL,
  correction_json TEXT,            -- Correction | null
  new_words_json TEXT,             -- NewWord[] | null
  hint_telugu TEXT,
  suggested_replies_json TEXT,     -- string[] | null
  created_at TEXT NOT NULL
)
-- index: (session_id, created_at)
-- index: sessions(started_at)

vocabulary (
  id TEXT PRIMARY KEY,
  term TEXT NOT NULL COLLATE NOCASE UNIQUE,
  meaning_telugu TEXT NOT NULL,
  example TEXT NOT NULL DEFAULT '',
  source_session_id TEXT,
  created_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  times_seen INTEGER NOT NULL DEFAULT 1
)
```

Queries: `createSession`, `getSession`, `getMessages` (ordered `created_at, rowid`), `addMessage` (also upserts new words), `addTurnMessages` (transactional: re-checks the session is still open, then inserts the user + assistant messages together; returns `null` if the session ended/disappeared while the AI call was in flight), `endSession` (updates only when `ended_at IS NULL`, so the first review wins), `deleteSession`, `getAllSessions`, `getAllMessages`, `getAllVocabulary` (ordered `last_seen_at DESC`).

Vocabulary upsert on `term` conflict: updates `meaning_telugu`, replaces `example` only when the new one is non-empty, updates `last_seen_at`, increments `times_seen`. Duplicate terms inside one turn are deduplicated before upserting so `times_seen` increments once per turn. Deleting a session removes its messages (cascade) but **not** vocabulary (no FK on `source_session_id`).

JSON parse failures on stored blobs degrade to `null`/`[]` rather than throwing.

### Progress (`src/lib/progress.ts`)

`getProgressData()` runs on every `GET /api/progress` and for Smart practice focus context.

- **Practice sessions** = sessions with at least one `user` message. Sessions with no user turns are excluded from all stats and recent lists.
- **Duration per session** = stored `durationSeconds` if non-null, otherwise `min(7200, now - startedAt)` in seconds (so unfinished sessions still count time).
- **Totals:** sessions, completedSessions (`endedAt != null`), minutes (`ceil(totalSeconds / 60)` when seconds > 0), turns (user messages), words (`wordsIn()` on user messages), corrections (assistant messages with a correction), correctionsPer100 (`round(corrections / words * 100 * 10) / 10`, 0 if no words), vocabulary count, practiceDays (distinct local calendar days of session starts).
- **Streak:** local date keys (`YYYY-MM-DD` from local time). Longest = longest run of consecutive practice days. Current = consecutive run ending at the most recent practice day, counted only if that day is today or yesterday (otherwise 0).
- **Activity:** 14 days ending today (oldest → newest), each with local date key, short weekday label (`en-IN`), `minutes` (ceil of that day's seconds), and session count.
- **Skills:** take the **last 10** practice sessions that have a rating; averages of grammar/vocabulary/fluency/task rounded to 1 decimal; `overall` = average of per-session means; `estimatedLevel` = the most recent rated session's level; `ratedSessions` = count; `null` if none.
- **Errors:** correction counts grouped by category, sorted by count desc then label; each includes the latest correction example.
- **Vocabulary:** up to 100 most recently seen items.
- **Recent sessions:** up to 10 practice sessions, newest first, with `messageCount`, `turnCount`, `correctionCount`.

`getFocusContext()` builds a short English context for Smart practice: current estimated level, top 3 correction categories, and up to 5 words to recycle. Returns `undefined` when there are no speaking turns.

### HTTP helpers (`src/lib/http.ts`)

- `errorResponse(message, status)` → `{ error: message }`.
- `handleRouteError(error)`: `AiError` → its status/message; `ZodError` → 400 with first issue; anything else → generic 500 (no internals leaked).
- `readJson(request)` → parsed JSON or `null`.

## Main flows

### Start a conversation (`POST /api/sessions`)

1. Validate mode, level, topic (≤ 80 chars), optional `aiConfig`.
2. Create the session row (`endedAt` null).
3. If `aiConfig` was sent, generate a mode-specific opening line (with focus context when mode is `adaptive`). On any failure, keep a canned opening per mode and set `warning`; the session is still created. The canned openings for built-in roleplay scenarios are in character, guided openings match their topic, free talk invites the learner to choose, and adaptive starts balanced.
4. Store the opening as an assistant message with its suggested replies.
5. Return the fresh session and all messages.

### One chat turn (`POST /api/chat/turn`)

1. Validate `sessionId`, `content` (1–2000 chars), `aiConfig` (required).
2. Reject missing/ended sessions.
3. Load the last 20 messages, call `generateTurn` with history (coach trims to last 18) and learner text.
4. Only **after** the AI succeeds, store the user message and then the assistant message in one transaction (`addTurnMessages`), re-checking that the session has not ended meanwhile. New words update the vocabulary table. If the session ended during the AI call, nothing is stored and the route returns 400.
5. Return `{ userMessage, assistantMessage }`. On failure nothing is stored; the client removes its optimistic bubble and puts the text back in the input.

### Hint (`POST /api/chat/hint`)

Requires an existing, unfinished session with at least one assistant message. Calls `generateHint` with the conversation and mode context and returns `{ hintTelugu }` containing a short English hint (the field name is kept for compatibility). Hints are not persisted; the Talk screen shows the latest hint in a dismissible callout until the next turn.

### End & review (`POST /api/sessions/[id]/end`)

1. Body: optional `aiConfig`, optional `durationSeconds` (0–4h). Missing duration falls back to seconds since start, capped at 4h.
2. If already ended, return `{ session }` unchanged.
3. Start from `fallbackSummary(messages)`. If `aiConfig` is present **and** there is at least one user turn, try `generateSummary`; failures keep the fallback and add a `warning`.
4. Persist `endedAt`, duration, summary JSON, rating JSON; return `{ session, warning? }`.

### Progress and export

- `GET /api/progress` → `getProgressData()` (force-dynamic).
- `GET /api/export` → `{ app: "Jingo", version: 1, exportedAt, sessions, messages, vocabulary }` with `Content-Disposition: attachment; filename="jingo-backup-YYYY-MM-DD.json"`. No AI config or key is part of the database or the export.

### Session detail

`GET /api/sessions/[id]` returns `{ session, messages }` (sorted oldest first) or 404. The page lets an unfinished session be ended via the same end endpoint, and can `DELETE` the session (cascade messages). After delete the client navigates to `/progress`.

## Error handling and fallbacks

| Failure | Behaviour |
| --- | --- |
| Invalid request body | 400 `{ error }` with the first Zod message. |
| Missing model, required key, or malformed base URL | 400 from `generateJson` (e.g. "Add your OpenAI API key in Settings."). |
| Provider 401/403, 404, 429, 5xx | Friendly mapped message, status 502 (429 kept as 429). |
| Timeout / unreachable / unknown | 504 "timed out" or 502 "Could not reach the AI provider…" / redacted detail. |
| Invalid JSON or schema after 2 attempts | 502 "The AI returned an unexpected response shape. Please try again." |
| Missing/invalid base URL | 400 with a base-URL validation message (checked before any provider fetch). |
| Opening generation fails | Session still created with canned opening + `warning`. |
| Turn generation fails | 4xx/5xx; no DB writes; UI restores the draft and shows the error. |
| Hint fails | Error shown; conversation unaffected. |
| Summary/rating generation fails | `fallbackSummary` saved (no rating) + `warning`; session ends normally. |
| Unexpected server error | Generic 500 message; details not sent to client. |

## Security and privacy model

- No accounts, no cookies/sessions, no analytics. Everything is on localhost.
- The only persistent storage is the SQLite file and the browser's `localStorage`. Speech uses the browser's Web Speech API (Chrome/Edge may use their own online recognition service — that is the browser's behaviour, not this app's). When the browser supports on-device recognition and the language pack is installed (via "Use offline voice"), Jingo runs recognition locally with `processLocally = true`.
- `data/jingo.db` never contains API keys. Backups never contain API keys.
- Server routes receive the key in the request body; they must never log request bodies or headers.
- Provider error text is redacted and truncated before surfacing.
- Do not expose the server to the internet without adding authentication and proper secret storage.

## Deliberate limitations / non-goals

- Turn-based, non-streaming chat; one AI call per learner turn.
- Voice depends on browser support; pronunciation is not scored.
- No spaced-repetition scheduling, pronunciation assessment, multi-user support, cloud sync, or gamified paths/XP/badges.
- The level estimate is a practice aid from a simple rubric on recent sessions, not a certification.
