---

title: "Quick Start"
description: "Get running in 5 minutes"
---

# Quick Start

Get Jingo running locally in under 5 minutes.

## Prerequisites

- **Node.js 24+** (uses built-in `node:sqlite`)
- **pnpm** (lockfile is `pnpm-lock.yaml`)

## Install & Run

```bash
git clone <your-repo-url>
cd jingo
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## First-Time Setup

1. Go to **Settings** (top nav on desktop, bottom nav on mobile)
2. Choose your AI provider: **OpenAI**, **Anthropic**, **Google Gemini**, **OpenRouter**, **Custom OpenAI-compatible**, or **Ollama (local)**
3. Enter your model name and API key (leave empty for Ollama/Custom if not required)
4. Click **Test connection** — you should see "Connected successfully."
5. Click **Save settings**
6. Go to **Talk**, choose a mode and level, click **Start talking**

## Production Build

```bash
pnpm build
pnpm start
```

Then open [http://localhost:3000](http://localhost:3000).

## Port Configuration

Default port is `3000`. To change:

```bash
pnpm dev -- -p 3001
```

## Next Steps

<NextSteps>
  <NextStep href="/docs/configuration" title="Configuration" description="Environment variables, database path, AI provider details" />
  <NextStep href="/docs/architecture" title="Architecture" description="Request flows, AI layer, database schema, progress calculations" />
</NextSteps>
