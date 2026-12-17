---

title: "Setup"
description: "Requirements, install, dev server"
---

# Development Setup

## Requirements

- **Node.js 24 or newer** (uses built-in `node:sqlite`; older Node versions fail at import time)
- **pnpm** (lockfile is `pnpm-lock.yaml`; `packageManager` is pinned in `package.json`)

## Install

```bash
pnpm install
```

## Commands

| Command          | Purpose                                  |
| ---------------- | ---------------------------------------- |
| `pnpm dev`       | Dev server on http://localhost:3000      |
| `pnpm build`     | Production build                         |
| `pnpm start`     | Serve production build                   |
| `pnpm typecheck` | `tsc --noEmit` (must pass before commit) |

There is no test runner or linter configured — `typecheck`, `build`, and the manual/mock end-to-end check in [Testing & Mock AI](/docs/development/testing) are the verification steps.

## Port Configuration

Default port: `3000`

```bash
# Change dev port
pnpm dev -- -p 3001
```

## Configuration

| Variable        | Default                                       | Purpose                                                                                                                       |
| --------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `JINGO_DB_PATH` | `data/jingo.db` (relative to `process.cwd()`) | SQLite database file. Parent directories are created automatically. `MAATALU_DB_PATH` is still accepted as a legacy fallback. |

AI settings are **not** environment variables — they live in the browser's `localStorage` (`jingo.aiConfig.v1`) and are configured through the Settings screen. The server never reads AI keys from env or files.

## Local Data and Resetting

- DB files live in `data/` and are gitignored (`data/*.db`, `data/*.db-*`). WAL mode creates `-shm` and `-wal` sidecars; they are ignored too.
- To reset all data: stop any running server, then delete `data/jingo.db`, `data/jingo.db-shm`, `data/jingo.db-wal` (PowerShell: `Remove-Item .\data\jingo.db* -Force`). The schema is created on next DB access.
- To clear only the browser AI settings, remove `jingo.aiConfig.v1` from `localStorage` (or use "Remove saved settings" in Settings).
- To clear voice preference, remove `jingo.voice.v1` from `localStorage`.
- The database stores everything user-created; never commit it.

## Project Structure

```
src/
  app/
    layout.tsx               # fonts, metadata, AppShell
    globals.css              # HUD design tokens, .hud-panel, .hud-btn, .hud-input
    page.tsx                 # "/" → TalkScreen
    progress/page.tsx        # "/progress" → ProgressScreen
    sessions/[id]/page.tsx   # "/sessions/[id]" → SessionDetailScreen
    settings/page.tsx        # "/settings" → SettingsScreen
    docs/                    # /docs documentation site
    api/                     # route handlers
  components/
    app-shell.tsx            # sticky header, nav, mobile bottom nav
    docs-layout.tsx          # docs sidebar navigation, breadcrumb, previous/next
    mdx-components.tsx       # MDX component map for docs
    mdx-copy-button.tsx      # client copy button for docs code blocks
    hud.tsx                  # ArcReactor, RadialGauge
    talk-screen.tsx          # setup → chat → summary + voice
    message-bubble.tsx       # coach/user message, corrections, hints
    session-review.tsx       # SessionSummaryBlock + SessionRatingBlock
    session-detail-screen.tsx # transcript/review page
    progress-screen.tsx      # dashboard (stats, charts, mistakes, words)
    settings-screen.tsx      # provider/model/key form, test connection
    skill-bar.tsx            # cyan 0–5 bar
  hooks/use-speech.ts        # useSpeechRecognition + useSpeechSynthesis
  lib/
    types.ts                 # shared domain types
    ai/presets.ts            # provider presets, labels, topics
    ai/providers.ts          # fetch adapters, redaction, JSON parsing
    ai/prompts.ts            # system/user prompts for all AI calls
    ai/schemas.ts            # Zod schemas for AI config & output
    ai/coach.ts              # structured calls with retry, fallback
    db.ts                    # node:sqlite schema + queries
    progress.ts              # getProgressData(), getFocusContext()
    format.ts                # duration/date/word-count/rating helpers
    client-config.ts         # localStorage load/save/clear
    server-config.ts         # normalize AiConfig on server
    api-client.ts            # apiFetch<T>() + ApiError
    http.ts                  # errorResponse, handleRouteError, readJson
```

## Database

- **File**: `data/jingo.db` (or `JINGO_DB_PATH`)
- **Engine**: `node:sqlite` `DatabaseSync` in WAL mode
- **Singleton**: `globalThis.__jingoDb`
- **Tables**: `sessions`, `messages`, `vocabulary`
- **Reset**: `Remove-Item .\data\jingo.db* -Force`

## LocalStorage Keys

| Key                 | Purpose                          |
| ------------------- | -------------------------------- |
| `jingo.aiConfig.v1` | AI provider, model, key, baseUrl |
| `jingo.voice.v1`    | Selected speech synthesis voice  |

Legacy `maatalu.*` keys are migrated automatically on first load.

## Browser and Speech Notes

- Voice input uses `SpeechRecognition`/`webkitSpeechRecognition`; synthesis uses `speechSynthesis`. Chrome and Edge have the best support.
- On non-iOS browsers `useSpeechRecognition` requests `getUserMedia({ audio: true })` before starting recognition, so blocked permission, missing/busy microphones and insecure origins produce specific messages (site-settings steps, no device, busy, use localhost/HTTPS). iOS Safari skips the preflight because it needs the tap gesture to go straight to `recognition.start()`. Mic access problems show a "Try mic again" action, and "Type instead" focuses the composer.
- Speech recognition may need network access in Chrome/Edge. Transient `network` errors are retried twice with short backoff (350 ms, 900 ms). If a session ends on its own while the user is still listening, it restarts with a guard against tight loops.
- Where the browser supports on-device recognition (`SpeechRecognition.available`/`install`), a network error offers "Use offline voice", which installs the `en-IN` language pack and runs recognition with `processLocally = true`. When the offline pack is available, recognition prefers it.
- Mic input appends the final transcript to the draft without auto-sending. Tapping the mic button to stop lets the browser finish the current phrase and delivers any final result; sending, ending, starting a new session, or unmounting cancels recognition cleanly. Final chunks are accumulated (not overwritten) and flushed on stop/end.
- `useSpeechSynthesis` stores the chosen voice in `localStorage["jingo.voice.v1"]` (non-sensitive; the AI key remains only under `jingo.aiConfig.v1`). "Auto (system)" clears that preference and uses the browser's `en-IN` voice. Speaking again cancels the previous utterance and waits briefly before queuing the new one. The Listen button on each coach message reflects the active utterance and can stop it (auto-speak is independent).
- `apiFetch()` aborts requests after 90s (the server's provider timeout is 60s) and maps timeout/network failures to friendly `ApiError` messages.
- There is no streaming; AI responses arrive in a single response.

## Git Notes

- Everything except `node_modules/`, `.next/`, `out/`, DB files, build info, `.env*`, and logs is tracked (see `.gitignore`).
- `next-env.d.ts` is generated by Next and is intentionally tracked; `tsconfig.json` includes `.next/dev/types/**/*.ts`.
- Before committing: `pnpm typecheck`, `pnpm build`, make sure no test DB or temp files are staged, and update docs when behaviour/contracts/design change.

## Verification Before Committing

1. `pnpm typecheck` and `pnpm build` both pass.
2. For UI or flow changes, run the mock-provider end-to-end check and check the browser console is clean.
3. For visual changes, inspect Talk setup/chat/summary, Settings, Progress, and session detail at desktop and narrow widths; keep test data out of the repo.
4. Clean up: stop dev/prod and mock servers, delete `data/jingo.db*` test data and remove any test AI config from `localStorage`.

## Next Steps

<NextSteps>
  <NextStep href="/docs/development/testing" title="Testing & Mock AI" description="End-to-end verification with mock provider" />
  <NextStep href="/docs/development/recipes" title="Common Recipes" description="Add providers, modes, routes, modify progress" />
</NextSteps>
