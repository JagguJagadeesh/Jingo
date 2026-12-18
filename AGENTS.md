# Jingo — Project Guide for Agents

Jingo is a personal, single-user, local-first web app that helps a Telugu native speaker practise English through one-on-one AI conversation (text and browser voice) and track progress. The user brings their own AI provider key (BYOK). There are no accounts, no cloud sync, no social features, and no gamification beyond streaks and progress stats.

**Read these before making non-trivial changes:**

- [`docs/architecture.md`](docs/architecture.md) — request flows, AI layer, database, progress calculations, privacy model.
- [`docs/api-reference.md`](docs/api-reference.md) — every route, request/response shape, and error behaviour.
- [`docs/design-system.md`](docs/design-system.md) — the light HUD design system and rules for adding UI.
- [`docs/development/setup.md`](docs/development/setup.md) — local setup, configuration, browser/speech notes, git notes.
- [`docs/development/testing.md`](docs/development/testing.md) — mock AI end-to-end testing, verification checklist, cleanup.
- [`docs/development/recipes.md`](docs/development/recipes.md) — common change recipes.
- [`docs/development/troubleshooting.md`](docs/development/troubleshooting.md) — common issues and fixes.
- [`docs/privacy.md`](docs/privacy.md) — data handling, key safety, threat model.
- [`README.md`](README.md) — user-facing docs (setup and features).
- The docs are also rendered in the app at `/docs` from the Markdown files in `docs/`; keep page metadata in `src/features/docs/lib/doc-types.ts` in sync when adding/removing pages.

## Commands

| Command          | Purpose                                                             |
| ---------------- | ------------------------------------------------------------------- |
| `pnpm install`   | Install dependencies (lockfile is `pnpm-lock.yaml`).                |
| `pnpm dev`       | Dev server on http://localhost:3000.                                |
| `pnpm typecheck` | `tsc --noEmit`. Must pass before committing.                        |
| `pnpm build`     | Production build. Must pass before committing.                      |
| `pnpm start`     | Serve the production build.                                         |
| `pnpm check`     | Biome lint + format check. Must pass before committing.             |
| `pnpm lint`      | Biome lint only.                                                    |
| `pnpm format`    | Biome formatter (`pnpm exec biome check --write .` fixes in place). |

Requires **Node.js 24+** (the app uses built-in `node:sqlite`) and **pnpm** (`packageManager` is pinned in `package.json`). No native build step. Do not add an npm `package-lock.json`.

## Non-negotiable constraints

- **Personal and local.** Keep it single-user with no login, signup, cloud sync, telemetry, social features, or leaderboards. Streaks and stats are fine; XP, levels-as-game, badges, and paths are not wanted.
- **BYOK and key safety.** The AI config (provider, model, API key, base URL) lives only in browser `localStorage` under `jingo.aiConfig.v1`. It is sent per request to local API routes, used to call the provider, and never written to SQLite, files, or logs. Provider errors are redacted (`redact()` in `src/shared/lib/ai/providers.ts`). Never weaken this. Never log request bodies.
- **Progress numbers are deterministic.** Totals, words, streaks, correction rates, activity and recurring mistakes are computed in `src/features/progress/lib/progress.ts` from stored messages/session metadata — never ask the AI to compute them. The AI only labels corrections and optionally rates a finished session.
- **No fake scores.** If the AI review fails, `fallbackSummary()` saves a plain recap with `rating: null` and the UI says no rating was saved. Do not invent ratings.
- **Preserve API contracts.** Existing request/response shapes are documented in `docs/api-reference.md`; UI work must not break them.
- **Language policy.** Keep the whole interface and coaching copy in English. Telugu script is allowed only inside chat for understanding new words (`newWords[].meaningTelugu`, shown in `MessageBubble`). The legacy field names `explanationTelugu` and `hintTelugu` stay for API/DB compatibility but hold English text; old stored Telugu values in those fields and coach comments are hidden by `containsTelugu()`. Never add Telugu UI labels or setup copy.
- **Zero-key providers must keep working.** Ollama and custom endpoints with an empty key are valid (`requiresKey: false` in `presets.ts`).
- **No new dependencies** unless clearly needed. The app deliberately uses `fetch` adapters and `node:sqlite` instead of SDKs/ORMs.

## Stack and layout

- Next.js 16.5 App Router, React 19, TypeScript 5.9 (strict), Tailwind CSS 4 (`@theme` tokens in `src/app/globals.css`), Zod 4, `lucide-react`, `next/font` (Orbitron, Rajdhani, JetBrains Mono, Noto Sans Telugu), `next-mdx-remote` + `rehype-pretty-code`/`shiki` for the `/docs` site.
- Path alias `@/*` → `src/*`.
- No `src/app/api` helper layer beyond `src/shared/lib/http.ts` and `src/shared/lib/api-client.ts`.

```text
src/
  app/
    layout.tsx               fonts, metadata, themeColor, AppShell wrapper
    globals.css              light HUD design tokens, .hud-panel/.hud-btn/.hud-input, .telugu, animations
    (talk)/
      page.tsx               "/"        → TalkScreen
      api/sessions/route.ts  POST create session + opening
      api/chat/turn/route.ts chat turn
      api/chat/hint/route.ts hint
    (dashboard)/
      progress/page.tsx      "/progress" → ProgressScreen
      settings/page.tsx      "/settings"  → SettingsScreen
      sessions/[id]/page.tsx "/sessions/[id]" → SessionDetailScreen
    docs/
      page.tsx               "/docs"      → docs introduction
      [...slug]/page.tsx     "/docs/:slug" → rendered Markdown docs
    api/                     remaining route handlers (see docs/api-reference.md)
  features/
    talk/
      components/            talk-screen, message-bubble, voice-selector
      hooks/use-speech.ts    useSpeechRecognition (Web Speech API) + useSpeechSynthesis
    sessions/components/     session-review (shared), session-detail-screen
    progress/
      components/            progress-screen, skill-bar
      lib/progress.ts        getProgressData(), getFocusContext()
    settings/components/     settings-screen
    docs/
      components/            docs-layout, mdx-components, mdx-copy-button
      lib/                   doc-types, docs, docs-server (MDX compile + cache)
  shared/
    ui/                      arc-reactor.tsx, radial-gauge.tsx (ArcReactor, RadialGauge)
    components/app-shell.tsx sticky header with reactor brand, desktop nav, mobile bottom nav (skipped on /docs)
    lib/
      types.ts               shared domain types
      ai/presets.ts          provider presets/order, labels, topic lists, defaults
      ai/providers.ts        fetch adapters (OpenAI-compatible, Anthropic, Gemini), redaction, JSON parsing
      ai/prompts.ts          system/user prompts, scenarios, canned fallback openings
      ai/schemas.ts          Zod schemas for AI config and structured AI output
      ai/coach.ts            structured calls with 1 retry, fallbackSummary
      ai-config.ts           normalizeAiConfig (shared by client + server)
      client-config.ts       localStorage load/save/clear/is-usable
      db.ts                  node:sqlite schema + queries (cached statements)
      format.ts              duration/date/word-count/rating helpers, MAX_SESSION_SECONDS
      api-client.ts          apiFetch<T>() + ApiError
      http.ts                errorResponse, parseBody, handleRouteError (sanitised)
```

## How the pieces connect (short version)

1. **Settings** loads/saves `AiConfig` to `localStorage` and calls `POST /api/ai/test`.
2. **Talk setup** calls `POST /api/sessions` with `mode`, `level`, `topic`, `aiConfig`. The server creates the session row, asks the AI for an opening line (falls back to a canned opening with `warning` on failure), stores the assistant message, and returns `{ session, messages, warning? }`.
3. **Chat turn** posts to `/api/chat/turn`: server loads the last 20 messages, calls the AI for structured JSON (reply, optional correction, hint, ≤3 new words, ≤3 suggested replies), then stores user + assistant messages. New words upsert into `vocabulary` (case-insensitive unique term, increments `times_seen`). If the AI call fails, **no message is stored** and the client restores the draft.
4. **Hint** posts to `/api/chat/hint` and returns a short English nudge (response field `hintTelugu` for compatibility) shown separately from messages.
5. **End & review** posts to `/api/sessions/[id]/end`; server computes duration, generates summary + optional rating (or fallback), stores them and marks `endedAt`. Idempotent: ending an already-ended session returns it unchanged.
6. **Progress** is computed on demand by `GET /api/progress`; **export** returns a JSON backup without the AI key.
7. Unfinished sessions can be finished from the session detail page. Deleting a session cascades its messages but leaves the word bank.

Full details, including prompts, retries, and every calculation, are in [`docs/architecture.md`](docs/architecture.md).

## UI rules (important)

The UI is a **light, premium HUD**: white/very light surfaces with cyan-tinted glass panels, an arc-reactor cyan primary accent, Iron Man gold for energy/level/primary CTAs, ember coral for corrections/errors, signal green for success, thin grids, orbit rings and gauges. Keep it cohesive and legible — premium, not cluttered marketing fluff. Never reintroduce dark-theme text colors on the light background.

- Palette tokens live in `@theme` in `globals.css`: `void`/`abyss`/`panel`/`panel-2`/`line` light surfaces; `arc-*` cyan (primary; `arc-700` for text, `arc-500` for fills); `gold-*` (energy, level, main CTA; `gold-700`/`gold-800` for text); `ember-*` (corrections/errors, `ember-700` for text); `signal-*` (success, `signal-700` for text); `ink-*` INVERTED scale — `ink-50` is the darkest text (#0f172a), `ink-300`/`ink-400` secondary/meta, `ink-500+` is nearly white and must not be used for text on light backgrounds. Avoid raw hex outside `globals.css` and a few gradient stop classes.
- Fonts: `font-display` = Orbitron (page titles, headings, buttons, big numbers, HUD labels); `font-sans` = Rajdhani (body/UI); `font-mono` = JetBrains Mono (metrics, model names, URLs, micro-labels); `.telugu` = Noto Sans Telugu only for chat new-word meanings. Never uppercase or letter-space Telugu text. Micro-labels are ≥10px (`text-[10px]`), never `text-[7/8/9px]`.
- Panels use `.hud-panel` (light gradient, 1px border, radius, corner brackets via `::before/::after`; `.hud-panel-quiet` tones brackets down). Buttons: `.hud-btn-primary` (cyan), `.hud-btn-gold`, `.hud-btn-ghost`. Inputs/selects/textareas: `.hud-input`. Callouts: `.hud-callout` + `-arc/-gold/-ember/-signal`. Micro-label: `.hud-label`.
- Use the shared primitives in `src/shared/ui/` (`ArcReactor`, `RadialGauge`) and `globals.css` (`hud-grid-bg`, `hud-skeleton`, `animate-bar-rise`, `animate-bar-grow`, `animate-fade-up`) rather than one-off bespoke SVG/CSS. There are no glow classes (`text-glow-*`), no `.scanline`, and no raw-hex glow shadows — do not add them back.
- Keep the Talk chat card fitting the viewport: `h-[calc(100dvh-17rem)] min-h-[340px] sm:h-[calc(100dvh-15rem)]`. Verify at a short (~626px) window height.
- Shared review UI lives in `src/features/sessions/components/session-review.tsx` and is reused verbatim by the summary stage and session detail.
- All motion must stay behind the `prefers-reduced-motion` rules in `globals.css` (animations/transitions collapsed).
- Effects must never break readability or overlap controls: body text is `ink-50`/`ink-100`, secondary `ink-300`, meta `ink-400`; new-word Telugu meanings stay ≥13–15px with `.telugu`.

More in [`docs/design-system.md`](docs/design-system.md).

## Conventions and gotchas

- **Next 16 route params are promises:** `context: { params: Promise<{ id: string }> }` then `const { id } = await context.params`.
- All API validation uses Zod `safeParse` via `parseBody(request, schema, fallback)` (400 on failure); route-specific checks return `errorResponse(issue, 400)`. Wrap handlers in `try/catch` with `handleRouteError(error)` so `AiError`/`ZodError` messages survive and everything else is sanitised to a generic 500 (with a `console.error` for unexpected errors).
- Use `apiFetch<T>()` on the client (adds JSON header, `cache: "no-store"`, extracts `{ error }` messages).
- Routes that read SQLite export `dynamic = "force-dynamic"`.
- `src/shared/lib/db.ts` opens `data/jingo.db` (or `JINGO_DB_PATH`, with legacy `MAATALU_DB_PATH` fallback and one-time migration from `data/maatalu.db`) once per process via a `globalThis` singleton in WAL mode; prepared statements are cached by SQL string via `stmt()`. `localStorage` config/voice keys also migrate from `maatalu.*` to `jingo.*`. Editing the schema in `openDatabase()` must stay backward-compatible (`CREATE TABLE IF NOT EXISTS`).
- Talk messages are never streamed; one request returns the full assistant message.
- `TalkScreen` shows the hint from `/api/chat/hint` separately from stored `message.hintTelugu` callouts. `notice` is cleared after a successful turn.
- Speech: recognition appends final transcripts to the draft; synthesis has an Auto-speak toggle. Browsers without the Web Speech API simply disable voice.
- `AGENTS.md` contains two auto-managed Next.js blocks at the bottom. `next dev` re-adds them — keep them intact and put project instructions above them. When Next emits upgrade reminders via `experimental.agentUpgrade`, follow them unless the user declines.
- `data/` and `.next/` are gitignored; never commit a database, keys, or test exports.
- Windows/PowerShell is the primary dev environment; the app itself is OS-agnostic.

## Verification before committing

1. `pnpm typecheck` and `pnpm build` both pass.
2. For UI or flow changes, run the mock-provider end-to-end check from [`docs/development/testing.md`](docs/development/testing.md) (test connection → start each mode → turn with correction/word → hint → end/review → progress → detail → export) and check the browser console is clean.
3. For visual changes, inspect Talk setup/chat/summary, Settings, Progress, and session detail at desktop and narrow widths; keep test data out of the repo.
4. Clean up: stop dev/prod and mock servers, delete `data/jingo.db*` test data and remove any test AI config from `localStorage`.

## Where to change what

| Task                                                 | Files                                                                                                                                 |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Add/change a provider or model preset                | `src/shared/lib/ai/presets.ts`, maybe `providers.ts` if the wire format differs                                                       |
| Change coach behaviour / mode prompts / explanations | `src/shared/lib/ai/prompts.ts` (and schemas if output shape changes)                                                                  |
| Change structured output or validation               | `src/shared/lib/ai/schemas.ts`, `src/shared/lib/ai/coach.ts`                                                                          |
| Fix provider error handling / redaction              | `src/shared/lib/ai/providers.ts`                                                                                                      |
| Add a DB query or table                              | `src/shared/lib/db.ts` (+ types in `src/shared/lib/types.ts`)                                                                         |
| Change dashboard calculations                        | `src/features/progress/lib/progress.ts`                                                                                               |
| Add/change an API route                              | `src/app/**/route.ts` (incl. `(talk)/api`), document it in `docs/api-reference.md`                                                    |
| Change chat/session UI flow                          | `src/features/talk/components/talk-screen.tsx`, `message-bubble.tsx`, `src/features/sessions/components/session-review.tsx`           |
| Change visual style                                  | `src/app/globals.css` first, then components; update `docs/design-system.md`                                                          |
| Change speech behaviour                              | `src/features/talk/hooks/use-speech.ts`                                                                                               |
| Add/change a docs page                               | `docs/**/*.md`, metadata in `src/features/docs/lib/doc-types.ts`; MDX components in `src/features/docs/components/mdx-components.tsx` |

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
