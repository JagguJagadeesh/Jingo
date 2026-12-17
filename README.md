# Jingo — personal English speaking coach

A private, single-user web app for a Telugu speaker learning English. It focuses on two things:

1. **One-on-one conversation practice with an AI coach** — talk by text or voice, get gentle corrections in English with Telugu meanings for new words inside the chat, and finish each conversation with a short review.
2. **My Progress** — practice minutes, streaks, level estimate, recurring mistakes, a word bank, and every past conversation.

There are no accounts, no cloud sync, and no other users. Everything is stored locally. The app interface is English; Telugu appears only in chat for understanding new words.

## Quick start

Requirements: **Node.js 24 or newer** (the app uses Node's built-in SQLite module) and **pnpm**.

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

1. Go to **Settings**.
2. Choose your AI provider (OpenAI, Anthropic, Google Gemini, OpenRouter, a custom OpenAI-compatible endpoint, or local Ollama).
3. Choose or type a model name, paste your API key if needed, and click **Test connection**.
4. Click **Save settings**.
5. Go to **Talk**, choose a mode and level, and click **Start talking**.

After you finish a conversation with **End & review**, your stats appear on **Progress**.

## What is in the app

### Talk

Four practice modes, each with a distinct coaching style:

- **Free talk** — an open everyday conversation led by you.
- **Roleplay** — job interview, phone call, shop, doctor, travel, workplace small talk, restaurant. The coach stays in character for the whole scenario.
- **Guided topic** — introduce yourself, daily routine, work, weekend plans, food and family, asking for help. The coach keeps the conversation on your chosen topic.
- **Smart practice** — the coach adapts to your recent mistakes, target words and estimated level; new users get a balanced conversation.
- **Levels** — Beginner (A1–A2), Intermediate (B1), Advanced (B2+).

During a conversation:

- Type, or tap the mic to speak in English (browser speech recognition; Chrome and Edge work best).
- Replies can be read aloud using your browser's speech synthesis (toggle **Auto-speak** or use the per-message listen button).
- Each learner message can receive a **correction card**: what you said, a better version, a short English explanation, and an error category (grammar, vocabulary, word order, articles, prepositions, tense, spelling, politeness, other).
- Useful words are saved to your **word bank** automatically, with a Telugu meaning shown inside the chat.
- **Get hint** asks the coach for a short English nudge without giving away the full answer (shown in a dismissible gold callout).
- **Suggested replies** appear under the latest coach message for extra support.
- **End & review** creates a summary, strengths, focus areas, skill scores and an estimated CEFR range. If the AI review fails, a simple recap is saved instead and no fake scores are invented.

### Progress

- **Totals**: conversations, completed sessions, practice days, total practice minutes, speaking turns, English words spoken, corrections, corrections per 100 words, vocabulary size.
- **Streaks**: current and longest streak (consecutive days with at least one speaking turn).
- **Level estimate** and **skill bars** (grammar, vocabulary, fluency, task completion) based on up to the last 10 rated conversations.
- **14-day practice chart** with minutes and sessions per day.
- **Recurring mistake categories** with your latest example and correction.
- **Word bank** with terms, examples and how often you have seen them.
- **Recent conversations** and full transcripts.
- **Export backup** downloads all sessions, messages and vocabulary as JSON. API keys are never included.

You can reopen any conversation from Progress. If a conversation was left unfinished, its detail page lets you finish and review it. Deleting a conversation keeps your word bank.

### Settings

- Choose provider, model, API key, and base URL.
- **Test connection** runs a tiny request against your provider and shows success/failure with a friendly message.
- **Remove saved settings** clears the AI config from localStorage — use before leaving a shared computer.
- The key is stored **only in your browser's `localStorage`** under `jingo.aiConfig.v1` (an earlier `maatalu.aiConfig.v1` value is migrated automatically on first load).
- Each AI request sends the key to the local Next.js server, which forwards it to the provider and **does not save or log it**.
- Provider error messages are redacted before being shown to you.
- Conversations and progress live in `data/jingo.db` (SQLite) on this computer. An existing `data/maatalu.db` is moved to the new name automatically on first start. The database never stores the key.

### Voice

- **Speech recognition** (mic button): Web Speech API. Chrome and Edge work best; Firefox/Safari have limited support.
- **iOS Safari**: tap the mic, then speak immediately — iOS requires a user gesture per session.
- **Offline voice**: when the browser supports on-device recognition, a network error offers to install the English (India) language pack and run recognition locally.
- **Speech synthesis** (auto-speak toggle + per-message listen): uses browser voices; preference stored in `localStorage` (`jingo.voice.v1`).

## How the AI key is handled

- The API key is stored **only in your browser's `localStorage`** under `jingo.aiConfig.v1` (an earlier `maatalu.aiConfig.v1` value is migrated automatically on first load).
- Each AI request sends the key to the local Next.js server, which forwards it to the provider and **does not save or log it**.
- Provider error messages are redacted before being shown to you.
- Conversations and progress live in `data/jingo.db` (SQLite) on this computer. An existing `data/maatalu.db` is moved to the new name automatically on first start. The database never stores the key.
- Use **Remove saved settings** in Settings before leaving a shared computer.

This design is for a personal app on your own machine. Do not expose this server to the public internet without adding authentication and proper secret storage first.

## Configuration

| Setting         | Default         | Notes                                                                                        |
| --------------- | --------------- | -------------------------------------------------------------------------------------------- |
| Database path   | `data/jingo.db` | Override with the `JINGO_DB_PATH` environment variable. Legacy `MAATALU_DB_PATH` also works. |
| Dev server port | `3000`          | `pnpm dev -- -p 3001` to change.                                                             |

Model lists in Settings are examples only. Model names change often — type the exact model name from your provider's dashboard if it is not listed.

### Supported provider APIs

| Provider               | API used                                   | Base URL                                           |
| ---------------------- | ------------------------------------------ | -------------------------------------------------- |
| OpenAI, custom, Ollama | OpenAI-compatible `POST /chat/completions` | Provider base URL, usually ends in `/v1`           |
| OpenRouter             | OpenAI-compatible `POST /chat/completions` | `https://openrouter.ai/api/v1`                     |
| Anthropic              | `POST /messages`                           | `https://api.anthropic.com/v1`                     |
| Gemini                 | `POST /models/{model}:generateContent`     | `https://generativelanguage.googleapis.com/v1beta` |

For a custom endpoint, the base URL must be the prefix before `/chat/completions` — for example `https://api.example.com/v1`.

## Production build

```bash
pnpm build
pnpm start
```

Then open [http://localhost:3000](http://localhost:3000).

## Project structure (key files)

```
src/
  app/
    layout.tsx               fonts, metadata, AppShell wrapper
    globals.css              HUD design tokens, .hud-panel/.hud-btn/.hud-input, .telugu, animations
    page.tsx                 "/"        → TalkScreen
    progress/page.tsx        "/progress" → ProgressScreen
    sessions/[id]/page.tsx   "/sessions/[id]" → SessionDetailScreen
    settings/page.tsx        "/settings"  → SettingsScreen
    docs/                    "/docs" documentation site (MDX)
    api/                     route handlers (see docs/api-reference.md)
  components/
    app-shell.tsx            sticky header with reactor brand, desktop nav, mobile bottom nav
    docs-layout.tsx          docs sidebar, navigation, previous/next links
    mdx-components.tsx       MDX component map for docs
    mdx-copy-button.tsx      copy button for docs code blocks
    hud.tsx                  ArcReactor SVG mark + RadialGauge
    talk-screen.tsx          setup → chat → summary stages + voice wiring
    message-bubble.tsx       coach/user message, corrections, hints, new words, suggestions
    session-review.tsx       SessionSummaryBlock + SessionRatingBlock (shared by summary & detail)
    session-detail-screen.tsx transcript/review page, finish unfinished, delete
    progress-screen.tsx      dashboard (stats, level, accuracy, chart, mistakes, words, recent)
    settings-screen.tsx      provider/model/key/base URL form, test connection, save/remove
    skill-bar.tsx            cyan 0–5 bar, props: label, value, max?
    voice-selector.tsx       voice picker for speech synthesis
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

## Documentation

Read the full documentation in the app at [`/docs`](http://localhost:3000/docs) when the dev server is running, or browse the Markdown files:

- [`docs/introduction.md`](docs/introduction.md) — what Jingo is and why it exists.
- [`docs/quickstart.md`](docs/quickstart.md) — get running in 5 minutes.
- [`docs/configuration.md`](docs/configuration.md) — environment variables, database, AI settings.
- [`docs/architecture.md`](docs/architecture.md) — request flows, AI layer, database, progress calculations, privacy model.
- [`docs/api-reference.md`](docs/api-reference.md) — every route, request/response shape, and error behaviour.
- [`docs/design-system.md`](docs/design-system.md) — the JARVIS-style HUD design system and rules for adding UI.
- [`docs/development/setup.md`](docs/development/setup.md) — local setup, browser/speech notes, git notes.
- [`docs/development/testing.md`](docs/development/testing.md) — mock AI end-to-end testing, verification checklist, cleanup.
- [`docs/development/recipes.md`](docs/development/recipes.md) — common change recipes.
- [`docs/development/troubleshooting.md`](docs/development/troubleshooting.md) — common issues and fixes.
- [`docs/privacy.md`](docs/privacy.md) — data handling, key safety, threat model.

## Commands

| Command          | Purpose                                              |
| ---------------- | ---------------------------------------------------- |
| `pnpm install`   | Install dependencies (lockfile is `pnpm-lock.yaml`). |
| `pnpm dev`       | Dev server on http://localhost:3000.                 |
| `pnpm typecheck` | `tsc --noEmit`. Must pass before committing.         |
| `pnpm build`     | Production build. Must pass before committing.       |
| `pnpm start`     | Serve the production build.                          |

Requires **Node.js 24+** (the app uses built-in `node:sqlite`) and **pnpm** (`packageManager` is pinned in `package.json`). No native build step. Do not add an npm `package-lock.json`.

## License

Private project — not for distribution.
