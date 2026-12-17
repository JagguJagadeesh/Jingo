# API Reference

All routes are local Next.js App Router handlers under `src/app/api/`. There is **no authentication** — the app is for localhost/private use. Requests and responses are JSON unless noted. The browser sends the user's AI configuration with each AI-backed request; the server never persists it.

## Shared shapes

### `AiConfig`

```json
{
  "provider": "openai | anthropic | gemini | openrouter | custom | ollama",
  "model": "gpt-4o-mini",
  "apiKey": "sk-...",
  "baseUrl": "https://api.openai.com/v1"
}
```

- `apiKey` may be `""` for `custom` and `ollama`; required for the other providers.
- `baseUrl` may be omitted or empty to use the provider preset default. Trailing slashes are stripped server-side. It must be an `http://` or `https://` URL; malformed URLs return `400`. For `custom`, it must be set and must point to the prefix before `/chat/completions`.

### Errors

Non-2xx responses have the body:

```json
{ "error": "Human-readable message." }
```

- `400` — invalid body / missing model or key / invalid base URL / session already ended.
- `404` — session not found. Provider model/endpoint errors are mapped to `502` with a clear message.
- `429` — provider rate limit/quota (forwarded from provider).
- `502` — provider error (including rejected API key or model/endpoint not found), network failure, empty/invalid response, or review failure.
- `504` — provider request timed out (60s).
- `500` — unexpected server error; message is always generic (`Something went wrong on the local server. Please try again.`).

`handleRouteError()` in `src/lib/http.ts` maps `AiError` → its own status/message, `ZodError` → 400, everything else → 500.

### Message

```json
{
  "id": "uuid",
  "sessionId": "uuid",
  "role": "user | assistant",
  "content": "string",
  "correction": {
    "original": "I go to office yesterday",
    "corrected": "I went to the office yesterday",
    "explanationTelugu": "Use the past tense for yesterday's events and say 'the office'.",
    "category": "tense"
  },
  "newWords": [{ "term": "commute", "meaningTelugu": "ప్రయాణం చేయడం", "example": "I commute by bus." }],
  "hintTelugu": null,
  "suggestedReplies": ["It was a busy day at work."],
  "createdAt": "2026-01-01T10:00:00.000Z"
}
```

`correction` is `null` for user messages and for correct assistant turns. `newWords` is `[]` when none. Error categories: `grammar`, `vocabulary`, `word_order`, `articles`, `prepositions`, `tense`, `spelling`, `politeness`, `other`.

**Field-name compatibility:** `explanationTelugu`, `hintTelugu` and `meaningTelugu` keep their original names so the API, DB columns and older clients stay compatible. Current prompts put **English** in `explanationTelugu` and `hintTelugu`; only `newWords[].meaningTelugu` contains Telugu script. The UI renders Telugu only for new-word meanings inside chat/transcript; legacy Telugu values in hints, explanations or coach comments are hidden.

### Session

```json
{
  "id": "uuid",
  "mode": "free | roleplay | guided | adaptive",
  "level": "beginner | intermediate | advanced",
  "topic": "Everyday conversation",
  "startedAt": "2026-01-01T10:00:00.000Z",
  "endedAt": null,
  "durationSeconds": null,
  "summary": { "summary": "…", "strengths": ["…"], "focusAreas": ["…"] },
  "rating": {
    "grammar": 3,
    "vocabulary": 4,
    "fluency": 3,
    "task": 4,
    "estimatedLevel": "A2",
    "comment": "…"
  }
}
```

`summary` and `rating` are `null` until a review is saved. `estimatedLevel` ∈ `A1 | A2 | B1 | B2 | C1`.

---

## `POST /api/ai/test`

Tests connectivity and credentials with a tiny AI request.

**Request**

```json
{ "aiConfig": { "provider": "openai", "model": "gpt-4o-mini", "apiKey": "sk-..." } }
```

**Response `200`**

```json
{ "ok": true, "message": "Connected successfully." }
```

The message comes from the model's JSON reply (`{ "ok": true, "message": "..." }`) or defaults to `"Connected successfully."`. Invalid config → `400`; provider/key/network problems → mapped errors above (e.g. `502` "The AI provider rejected the API key…").

---

## `POST /api/sessions`

Creates a session and stores the coach's opening message.

**Request**

```json
{
  "mode": "free",
  "level": "beginner",
  "topic": "Everyday conversation",
  "aiConfig": { "…": "optional" }
}
```

- `mode`: `free | roleplay | guided | adaptive`
- `level`: `beginner | intermediate | advanced`
- `topic`: 1–80 chars. The client derives it via `topicForMode()`.
- `aiConfig`: optional. Without it (or if the opening call fails) a canned opening line is used.

**Response `200`**

```json
{
  "session": { "…": "Session" },
  "messages": [{ "…": "Message (role assistant)" }],
  "warning": "optional — present if the AI opening failed"
}
```

The session and its opening message are persisted even when `warning` is present. Prompts are mode-specific: Free talk is learner-led, Roleplay stays in character, Guided topic stays on the chosen topic, and Adaptive/Smart practice receives recent mistakes, words and estimated level. Without `aiConfig` (or if the opening call fails), a canned opening line is used; roleplay fallbacks are written in character for the built-in scenarios.

---

## `GET /api/sessions/[id]`

Returns one session and its transcript.

**Response `200`**

```json
{ "session": { "…": "Session" }, "messages": [{ "…": "Message" }] }
```

Messages are ordered oldest → newest (`created_at, rowid`). `404` if the session does not exist.

---

## `DELETE /api/sessions/[id]`

Deletes a session and all of its messages (FK cascade). Vocabulary entries are kept.

**Response `200`**

```json
{ "ok": true }
```

`404` if not found.

---

## `POST /api/sessions/[id]/end`

Ends a session, computing a summary and (optionally) a rating. Idempotent.

**Request** (body may be empty or `{}`)

```json
{
  "aiConfig": { "…": "optional" },
  "durationSeconds": 420
}
```

- `durationSeconds`: optional integer, 0…14400 (4 hours). If omitted, the server uses seconds elapsed since `startedAt`, capped at 4h.
- `aiConfig`: optional. The AI review runs only when `aiConfig` is present **and** the session has at least one user message.

**Response `200`**

```json
{
  "session": { "…": "Session with endedAt, durationSeconds, summary, rating" },
  "warning": "optional — present if the AI review failed and a fallback recap was saved"
}
```

Behaviour:

- Already ended → returns `{ "session": … }` unchanged.
- No user turns → "not enough conversation" summary, `rating: null`.
- AI review fails → `fallbackSummary()` recap, `rating: null`, `warning` set. The session still ends.
- AI succeeds → `summary` from AI; `rating` from AI or `null` if the model returned none.

---

## `POST /api/chat/turn`

Sends one learner message and gets the coach's structured reply. Both messages are stored only if the AI call succeeds.

**Request**

```json
{
  "sessionId": "uuid",
  "content": "I go to office yesterday",
  "aiConfig": { "…": "required" }
}
```

- `content`: 1–2000 chars after trimming.
- The server passes the last 20 stored messages to the coach (which uses the last 18 in the prompt), plus Smart-practice focus context for `adaptive` sessions.

**Response `200`**

```json
{
  "userMessage": { "…": "Message, role user, echoed content" },
  "assistantMessage": {
    "…": "Message, role assistant",
    "content": "That sounds like a busy day! …",
    "correction": { "…": "Correction or null" },
    "newWords": [{ "…": "up to 3 NewWord" }],
    "hintTelugu": "null or short English hint (legacy field name)",
    "suggestedReplies": ["up to 3 strings"]
  }
}
```

Errors:

- `404` "This session no longer exists."
- `400` "This session has already ended. Start a new conversation to keep practising." (also returned if the session was ended while the AI call was in flight; in that case nothing is stored)
- `400` validation message (empty / too long content, bad config).
- AI failures → `400/429/502/504` as above; **no DB writes occur**.

Side effect: `newWords` are upserted into `vocabulary` (case-insensitive `term`; updates meaning, last seen, `timesSeen += 1`).

---

## `POST /api/chat/hint`

Asks for a short English nudge based on the recent conversation and mode/scenario. Not persisted.

**Request**

```json
{ "sessionId": "uuid", "aiConfig": { "…": "required" } }
```

**Response `200`**

```json
{ "hintTelugu": "Try mentioning one thing you did this morning." }
```

The response field keeps its legacy name `hintTelugu`, but its value is English.

Errors: `404` missing session; `400` ended session or no assistant message yet ("Start the conversation first, then ask for a hint."); AI failures as above.

---

## `GET /api/progress`

Computes the dashboard payload from SQLite (`dynamic = "force-dynamic"`).

**Response `200`** — `ProgressData`:

```json
{
  "totals": {
    "sessions": 3,
    "completedSessions": 2,
    "minutes": 12,
    "turns": 14,
    "words": 96,
    "corrections": 5,
    "correctionsPer100": 5.2,
    "vocabulary": 7,
    "practiceDays": 2
  },
  "streak": { "current": 1, "longest": 2 },
  "activity": [
    { "date": "2026-01-01", "label": "Thu", "minutes": 0, "sessions": 0 }
  ],
  "skills": {
    "grammar": 3.5,
    "vocabulary": 4,
    "fluency": 3,
    "task": 4,
    "overall": 3.6,
    "estimatedLevel": "A2",
    "ratedSessions": 2
  },
  "errors": [
    {
      "category": "tense",
      "count": 3,
      "latest": { "…": "Correction" }
    }
  ],
  "vocabulary": [
    {
      "id": "uuid",
      "term": "commute",
      "meaningTelugu": "ప్రయాణం చేయడం",
      "example": "I commute by bus.",
      "sourceSessionId": "uuid | null",
      "createdAt": "…",
      "lastSeenAt": "…",
      "timesSeen": 2
    }
  ],
  "recentSessions": [
    {
      "id": "uuid",
      "mode": "free",
      "level": "beginner",
      "topic": "…",
      "startedAt": "…",
      "endedAt": "… | null",
      "durationSeconds": 300,
      "summary": { "…": "SessionSummary | null" },
      "rating": { "…": "SessionRating | null" },
      "messageCount": 6,
      "turnCount": 3,
      "correctionCount": 1
    }
  ]
}
```

- `activity` always has 14 entries (oldest → newest, ending today).
- `skills` is `null` when no practice session has a rating.
- `vocabulary` is capped at 100 items; `recentSessions` at 10 (newest first). `meaningTelugu` stores the raw word meaning; the Progress UI shows terms and examples only, so Telugu stays limited to chat/transcript new-word cards.
- Only sessions with at least one user message count toward stats. See `docs/ARCHITECTURE.md` for exact formulas.

---

## `GET /api/export`

Downloads a JSON backup (`dynamic = "force-dynamic"`).

**Response `200`**

- Headers: `Content-Type: application/json; charset=utf-8`, `Content-Disposition: attachment; filename="jingo-backup-YYYY-MM-DD.json"`, `Cache-Control: no-store`.
- Body:

```json
{
  "app": "Jingo",
  "version": 1,
  "exportedAt": "2026-01-01T10:00:00.000Z",
  "sessions": ["Session"],
  "messages": ["Message (all sessions, ordered oldest → newest)"],
  "vocabulary": ["VocabularyItem"]
}
```

The AI configuration and API key are never part of the database or the export.

---

## Route implementation map

| Route | File | Notes |
| --- | --- | --- |
| `POST /api/ai/test` | `src/app/api/ai/test/route.ts` | Calls `testAiConnection`. |
| `POST /api/sessions` | `src/app/api/sessions/route.ts` | Canned opening fallback per mode; `warning` on AI failure. |
| `GET`/`DELETE /api/sessions/[id]` | `src/app/api/sessions/[id]/route.ts` | Next 16 `params` is a Promise; `force-dynamic`. |
| `POST /api/sessions/[id]/end` | `src/app/api/sessions/[id]/end/route.ts` | Idempotent; fallback summary. |
| `POST /api/chat/turn` | `src/app/api/chat/turn/route.ts` | Stores both messages only after AI success. |
| `POST /api/chat/hint` | `src/app/api/chat/hint/route.ts` | Requires at least one assistant message. |
| `GET /api/progress` | `src/app/api/progress/route.ts` | `force-dynamic`. |
| `GET /api/export` | `src/app/api/export/route.ts` | `force-dynamic`; attachment download. |

Client helper: `apiFetch<T>(url, init)` from `src/lib/api-client.ts` sets `Content-Type: application/json` and `cache: "no-store"`, and throws `ApiError(message, status)` using the server's `{ error }` body.
