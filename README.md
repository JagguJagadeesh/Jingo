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

- **Free talk** — an open everyday conversation led by you.
- **Roleplay** — job interview, phone call, shop, doctor, travel, workplace small talk, restaurant. The coach stays in character for the whole scenario.
- **Guided topic** — introduce yourself, daily routine, work, weekend plans, food and family, asking for help. The coach keeps the conversation on your chosen topic.
- **Smart practice** — the coach adapts to your recent mistakes, target words and estimated level; new users get a balanced conversation.
- **Levels** — Beginner (A1–A2), Intermediate (B1), Advanced (B2+).

During a conversation:

- Type, or tap the mic to speak in English (browser speech recognition; Chrome and Edge work best).
- Replies can be read aloud using your browser's speech synthesis.
- Each learner message can receive a correction card: what you said, a better version, a short English explanation, and an error category.
- Useful words are saved to your word bank automatically, with a Telugu meaning shown inside the chat.
- **Get hint** asks the coach for a short English nudge without giving away the full answer.
- Suggested replies appear under the latest coach message for extra support.
- **End & review** creates a summary, strengths, focus areas, skill scores and an estimated CEFR range. If the AI review fails, a simple recap is saved instead and no fake scores are invented.

### Progress

- Conversations, completed sessions, practice days, total practice minutes, speaking turns and English words spoken.
- Current and longest streak.
- Level estimate and skill bars (grammar, vocabulary, fluency, task completion) based on up to the last 10 rated conversations.
- Corrections per 100 English words spoken.
- 14-day practice chart.
- Recurring mistake categories with your latest example and correction.
- Word bank with terms, examples and how often you have seen them.
- Recent conversations and full transcripts.
- **Export backup** downloads all sessions, messages and vocabulary as JSON. API keys are never included.

You can reopen any conversation from Progress. If a conversation was left unfinished, its detail page lets you finish and review it. Deleting a conversation keeps your word bank.

## How the AI key is handled

- The API key is stored **only in your browser's `localStorage`** under `jingo.aiConfig.v1` (an earlier `maatalu.aiConfig.v1` value is migrated automatically on first load).
- Each AI request sends the key to the local Next.js server, which forwards it to the provider and **does not save or log it**.
- Provider error messages are redacted before being shown to you.
- Conversations and progress live in `data/jingo.db` (SQLite) on this computer. An existing `data/maatalu.db` is moved to the new name automatically on first start. The database never stores the key.
- Use **Remove saved settings** in Settings before leaving a shared computer.

This design is for a personal app on your own machine. Do not expose this server to the public internet without adding authentication and proper secret storage first.

## Configuration

| Setting | Default | Notes |
| --- | --- | --- |
| Database path | `data/jingo.db` | Override with the `JINGO_DB_PATH` environment variable. |
| Dev server port | `3000` | `pnpm dev -- -p 3001` to change. |

Model lists in Settings are examples only. Model names change often — type the exact model name from your provider's dashboard if it is not listed.

### Supported provider APIs

| Provider | API used | Base URL |
| --- | --- | --- |
| OpenAI, custom, Ollama | OpenAI-compatible `POST /chat/completions` | Provider base URL, usually ends in `/v1` |
| OpenRouter | OpenAI-compatible `POST /chat/completions` | `https://openrouter.ai/api/v1` |
| Anthropic | `POST /messages` | `https://api.anthropic.com/v1` |
| Gemini | `POST /models/{model}:generateContent` | `https://generativelanguage.googleapis.com/v1beta` |

For a custom endpoint, the base URL must be the prefix before `/chat/completions` — for example `https://api.example.com/v1`.

## Production build

```bash
pnpm build
pnpm start
```

Then open [http://localhost:3000](http://localhost:3000).

Other scripts:

```bash
pnpm typecheck
```

## Documentation

- [`AGENTS.md`](AGENTS.md) — guide for coding agents working on this repo (rules, layout, conventions, verification).
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — request flows, AI layer, database schema, progress calculations, privacy model.
- [`docs/API.md`](docs/API.md) — every local API route, request/response shape, and error behaviour.
- [`docs/DESIGN.md`](docs/DESIGN.md) — the JARVIS-style HUD design system and rules for adding UI.
- [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md) — local setup, testing without a real API key (mock provider), verification checklist, cleanup.

## How it is built

- **Next.js 16 (App Router) + React 19 + TypeScript**
- **Tailwind CSS 4** with a dark JARVIS / Iron Man–inspired HUD design system in `src/app/globals.css` (arc-reactor cyan, gold, glass panels, HUD gauges and animations)
- **SQLite** through Node's built-in `node:sqlite` (`src/lib/db.ts`) — no native build step
- **Zod** for validating AI settings and AI responses
- Provider calls are made directly with `fetch` in `src/lib/ai/providers.ts`; no provider SDK is required
- `lucide-react` icons

### Project layout

```text
src/
  app/
    page.tsx                 Talk screen
    progress/page.tsx        Progress dashboard
    sessions/[id]/page.tsx   Conversation detail / transcript
    settings/page.tsx        AI provider and key settings
    api/
      sessions/              Create, read, delete, end sessions
      chat/turn/             One conversation turn + correction
      chat/hint/             English hint
      progress/              Aggregated progress data
      export/                JSON backup
      ai/test/               Provider connection test
  components/                UI screens and reusable pieces
  hooks/use-speech.ts        Browser speech recognition and speech synthesis
  lib/
    ai/presets.ts            Provider presets, labels, topic lists
    ai/providers.ts          OpenAI-compatible, Anthropic, Gemini calls
    ai/prompts.ts            Coach, hint, opening and evaluation prompts
    ai/schemas.ts            Zod schemas for AI output
    ai/coach.ts              Structured generation + fallbacks
    db.ts                    SQLite schema and queries
    progress.ts              Deterministic progress aggregation
    types.ts                 Shared types
```

### Data notes

- Progress counts are computed from stored messages and session metadata, not generated by the AI. The AI only labels corrections and rates completed sessions.
- Level estimates are a practice aid, not a certificate. They come from a simple rubric applied to recent conversations.
- Pronunciation is not scored. Browser speech recognition is used only to turn speech into text and can mishear words.
- AI responses are validated; if structured output is invalid, the server retries once and then reports an error or falls back where possible.

## Known limitations

- Text and voice input are turn-based; replies are not streamed token by token.
- Voice recognition and speech synthesis depend on the browser and operating system. Typing always works.
- The app is single-user and has no login. Keep it on localhost or a trusted private network.
- Model names and provider free tiers/quotas can change; check your provider dashboard if a call fails.
- Conversation quality and corrections depend on the model you choose. Larger models generally give better explanations and more reliable JSON.

## Troubleshooting

- **"The AI provider rejected the API key"** — re-paste the key in Settings, check for extra spaces, and confirm the key is active for the chosen provider.
- **"The model or endpoint was not found"** — check the model name and base URL. For custom endpoints, include the `/v1` prefix if the provider expects it.
- **"Could not reach the AI provider"** — check your internet connection (or that Ollama is running at the base URL shown in Settings).
- **Voice button is disabled** — the browser does not support the Web Speech API. Use Chrome or Edge, or type your replies.
- **AI returns an unexpected response** — try again or switch to a stronger model; click **Test connection** first.
