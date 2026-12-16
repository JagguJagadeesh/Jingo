# Maatalu — Project Guide for Agents

Maatalu is a personal, single-user, local-first web app that helps a Telugu native speaker practise English through one-on-one AI conversation (text and browser voice) and track progress. The user brings their own AI provider key (BYOK). There are no accounts, no cloud sync, no social features, and no gamification beyond streaks and progress stats.

**Read these before making non-trivial changes:**

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — request flows, AI layer, database, progress calculations, privacy model.
- [`docs/API.md`](docs/API.md) — every route, request/response shape, and error behaviour.
- [`docs/DESIGN.md`](docs/DESIGN.md) — the editorial design system and rules for adding UI.
- [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md) — local setup, mock AI testing, verification checklist, cleanup.
- [`README.md`](README.md) — user-facing docs (setup and features).

## Commands

| Command | Purpose |
| --- | --- |
| `npm install` | Install dependencies. |
| `npm run dev` | Dev server on http://localhost:3000. |
| `npm run typecheck` | `tsc --noEmit`. Must pass before committing. |
| `npm run build` | Production build. Must pass before committing. |
| `npm start` | Serve the production build. |

Requires **Node.js 24+** (the app uses built-in `node:sqlite`). No native build step.

## Non-negotiable constraints

- **Personal and local.** Keep it single-user with no login, signup, cloud sync, telemetry, social features, or leaderboards. Streaks and stats are fine; XP, levels-as-game, badges, and paths are not wanted.
- **BYOK and key safety.** The AI config (provider, model, API key, base URL) lives only in browser `localStorage` under `maatalu.aiConfig.v1`. It is sent per request to local API routes, used to call the provider, and never written to SQLite, files, or logs. Provider errors are redacted (`redact()` in `src/lib/ai/providers.ts`). Never weaken this. Never log request bodies.
- **Progress numbers are deterministic.** Totals, words, streaks, correction rates, activity and recurring mistakes are computed in `src/lib/progress.ts` from stored messages/session metadata — never ask the AI to compute them. The AI only labels corrections and optionally rates a finished session.
- **No fake scores.** If the AI review fails, `fallbackSummary()` saves a plain recap with `rating: null` and the UI says no rating was saved. Do not invent ratings.
- **Preserve API contracts.** Existing request/response shapes are documented in `docs/API.md`; UI work must not break them.
- **Zero-key providers must keep working.** Ollama and custom endpoints with an empty key are valid (`requiresKey: false` in `presets.ts`).
- **No new dependencies** unless clearly needed. The app deliberately uses `fetch` adapters and `node:sqlite` instead of SDKs/ORMs.

## Stack and layout

- Next.js 16.5 App Router, React 19, TypeScript 5.9 (strict), Tailwind CSS 4 (`@theme` tokens in `src/app/globals.css`), Zod 4, `lucide-react`.
- Path alias `@/*` → `src/*`.
- No `src/app/api` helper layer beyond `src/lib/http.ts` and `src/lib/api-client.ts`.

```text
src/
  app/
    layout.tsx               metadata, AppShell wrapper, scroll behaviour
    globals.css              design tokens, .card, .telugu, animations
    page.tsx                 "/"        → TalkScreen
    progress/page.tsx        "/progress" → ProgressScreen
    sessions/[id]/page.tsx   "/sessions/[id]" → SessionDetailScreen
    settings/page.tsx        "/settings"  → SettingsScreen
    api/                     route handlers (see docs/API.md)
  components/
    app-shell.tsx            sticky header, desktop text nav, mobile bottom nav
    talk-screen.tsx          setup → chat → summary stages + voice wiring
    message-bubble.tsx       coach/user message, corrections, hints, new words, suggestions
    session-review.tsx       SessionSummaryBlock + SessionRatingBlock (shared by summary & detail)
    session-detail-screen.tsx transcript/review page, finish unfinished, delete
    progress-screen.tsx      dashboard (stats, level, accuracy, chart, mistakes, words, recent)
    settings-screen.tsx      provider/model/key/base URL form, test connection, save/remove
    skill-bar.tsx            single-color 0–5 bar, props: label, value, max?
  hooks/use-speech.ts        useSpeechRecognition (Web Speech API) + useSpeechSynthesis
  lib/
    types.ts                 shared domain types
    ai/presets.ts            provider presets, labels, topics, defaults
    ai/providers.ts          fetch adapters (OpenAI-compatible, Anthropic, Gemini), redaction, JSON parsing
    ai/prompts.ts            system/user prompts for opening, turn, hint, summary, test
    ai/schemas.ts            Zod schemas for AI config and structured AI output
    ai/coach.ts              structured calls with 1 retry, fallbackSummary
    db.ts                    node:sqlite schema + queries (sessions, messages, vocabulary)
    progress.ts              getProgressData(), getFocusContext()
    format.ts                duration/date/word-count/rating helpers
    client-config.ts         localStorage load/save/clear/normalize/is-usable
    server-config.ts         normalize AiConfig on the server
    api-client.ts            apiFetch<T>() + ApiError
    http.ts                  errorResponse, handleRouteError (sanitised), readJson
```

## How the pieces connect (short version)

1. **Settings** loads/saves `AiConfig` to `localStorage` and calls `POST /api/ai/test`.
2. **Talk setup** calls `POST /api/sessions` with `mode`, `level`, `topic`, `aiConfig`. The server creates the session row, asks the AI for an opening line (falls back to a canned opening with `warning` on failure), stores the assistant message, and returns `{ session, messages, warning? }`.
3. **Chat turn** posts to `/api/chat/turn`: server loads the last 20 messages, calls the AI for structured JSON (reply, optional correction, hint, ≤3 new words, ≤3 suggested replies), then stores user + assistant messages. New words upsert into `vocabulary` (case-insensitive unique term, increments `times_seen`). If the AI call fails, **no message is stored** and the client restores the draft.
4. **Hint** posts to `/api/chat/hint` and returns a Telugu nudge shown separately from messages.
5. **End & review** posts to `/api/sessions/[id]/end`; server computes duration, generates summary + optional rating (or fallback), stores them and marks `endedAt`. Idempotent: ending an already-ended session returns it unchanged.
6. **Progress** is computed on demand by `GET /api/progress`; **export** returns a JSON backup without the AI key.
7. Unfinished sessions can be finished from the session detail page. Deleting a session cascades its messages but leaves the word bank.

Full details, including prompts, retries, and every calculation, are in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## UI rules (important)

The UI was deliberately redesigned to remove "AI slop". Do **not** reintroduce: gradient or patterned backgrounds, blur blobs, heavy/coloured shadows, nested cards, icon-in-coloured-square decorations, uppercase tracking eyebrow labels, pill/badge soup, pastel rainbow palettes, or marketing hero fluff.

- Warm cream paper (`cream-*`), dark ink text (`ink-*`), one deep teal accent, muted coral for corrections, warm amber for hints. All defined in `@theme` in `globals.css`.
- Serif (`font-display`, Georgia) only for page titles and big key numbers; system sans for UI; `font-mono` for model names/base URLs; `.telugu` for Telugu text.
- `.card` = flat `#fffdf9` surface, 1px `cream-200` border, `rounded-xl`. Buttons/inputs are `rounded-lg`, radius ≤ 12px.
- Icons only where functional (nav on mobile, listen, mic, send, hint, spinner, arrows); no decorative icon boxes.
- Section headings are normal-case 13px semibold labels; page titles are `font-display` 28–32px.
- Lists use `divide-y divide-cream-200`; stats use hairline dividers (`gap-px bg-cream-200`) with serif numbers.
- Keep the Talk chat card fitting the viewport: `h-[calc(100dvh-16rem)] min-h-[320px] sm:h-[calc(100dvh-14rem)]`. Verify at a short (~626px) window height.
- Shared review UI lives in `session-review.tsx` and is reused verbatim by the summary stage and session detail.
- `fade-in` is the only entry animation; reduced-motion rules in `globals.css` must stay.

More in [`docs/DESIGN.md`](docs/DESIGN.md).

## Conventions and gotchas

- **Next 16 route params are promises:** `context: { params: Promise<{ id: string }> }` then `const { id } = await context.params`.
- All API validation uses Zod `safeParse`; return `errorResponse(issue, 400)`. Wrap handlers in `try/catch` with `handleRouteError(error)` so `AiError`/`ZodError` messages survive and everything else is sanitised to a generic 500.
- Use `apiFetch<T>()` on the client (adds JSON header, `cache: "no-store"`, extracts `{ error }` messages).
- Routes that read SQLite export `dynamic = "force-dynamic"`.
- `src/lib/db.ts` opens `data/maatalu.db` (or `MAATALU_DB_PATH`) once per process via a `globalThis` singleton in WAL mode. Editing the schema in `openDatabase()` must stay backward-compatible (`CREATE TABLE IF NOT EXISTS`).
- Talk messages are never streamed; one request returns the full assistant message.
- `TalkScreen` shows the hint from `/api/chat/hint` separately from stored `message.hintTelugu` callouts. `notice` is cleared after a successful turn.
- Speech: recognition appends final transcripts to the draft; synthesis has an Auto-speak toggle. Browsers without the Web Speech API simply disable voice.
- `AGENTS.md` contains two auto-managed Next.js blocks at the bottom. `next dev` re-adds them — keep them intact and put project instructions above them. When Next emits upgrade reminders via `experimental.agentUpgrade`, follow them unless the user declines.
- `data/` and `.next/` are gitignored; never commit a database, keys, or test exports.
- Windows/PowerShell is the primary dev environment; the app itself is OS-agnostic.

## Verification before committing

1. `npm run typecheck` and `npm run build` both pass.
2. For UI or flow changes, run the mock-provider end-to-end check from [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md) (test connection → start → turn with correction/word → hint → end/review → progress → detail → export) and check the browser console is clean.
3. For visual changes, inspect Talk setup/chat/summary, Settings, Progress, and session detail at desktop and narrow widths; keep test data out of the repo.
4. Clean up: stop dev/prod and mock servers, delete `data/maatalu.db*` test data and remove any test AI config from `localStorage`.

## Where to change what

| Task | Files |
| --- | --- |
| Add/change a provider or model preset | `src/lib/ai/presets.ts`, maybe `providers.ts` if the wire format differs |
| Change coach behaviour / Telugu explanations | `src/lib/ai/prompts.ts` (and schemas if output shape changes) |
| Change structured output or validation | `src/lib/ai/schemas.ts`, `src/lib/ai/coach.ts` |
| Fix provider error handling / redaction | `src/lib/ai/providers.ts` |
| Add a DB query or table | `src/lib/db.ts` (+ types in `src/lib/types.ts`) |
| Change dashboard calculations | `src/lib/progress.ts` |
| Add/change an API route | `src/app/api/**/route.ts`, document it in `docs/API.md` |
| Change chat/session UI flow | `src/components/talk-screen.tsx`, `message-bubble.tsx`, `session-review.tsx` |
| Change visual style | `src/app/globals.css` first, then components; update `docs/DESIGN.md` |
| Change speech behaviour | `src/hooks/use-speech.ts` |

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
