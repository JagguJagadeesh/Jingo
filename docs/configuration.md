---

title: "Configuration"
description: "Environment variables, database, AI settings"
---

# Configuration

## Environment Variables

| Variable          | Default         | Purpose                                                                    |
| ----------------- | --------------- | -------------------------------------------------------------------------- |
| `JINGO_DB_PATH`   | `data/jingo.db` | SQLite database file. Parent directories created automatically.            |
| `MAATALU_DB_PATH` | (legacy)        | Fallback for old database path. One-time migration from `data/maatalu.db`. |

AI settings are **not** environment variables — they live in the browser's `localStorage` (`jingo.aiConfig.v1`) and are configured through the Settings screen.

## Database

- **Location**: `data/jingo.db` (or `JINGO_DB_PATH`)
- **Engine**: Node.js built-in `node:sqlite` (requires Node 24+)
- **Mode**: WAL (`PRAGMA journal_mode = WAL`)
- **Tables**: `sessions`, `messages`, `vocabulary`
- **Reset**: Delete `data/jingo.db*` files — schema recreates on next access

## AI Provider Settings

Configured in **Settings** screen, stored in `localStorage` under `jingo.aiConfig.v1`:

```json
{
  "provider": "openai | anthropic | gemini | openrouter | custom | ollama",
  "model": "gpt-4o-mini",
  "apiKey": "sk-...",
  "baseUrl": "https://api.openai.com/v1"
}
```

### Provider Details

<ProviderCard
name="OpenAI"
models={["gpt-4o-mini", "gpt-4.1-mini", "gpt-4o"]}
keyRequired={true}
description="GPT models from OpenAI"
baseUrl="https://api.openai.com/v1"
/>

<ProviderCard
name="Anthropic"
models={["claude-3-5-haiku-latest", "claude-3-5-sonnet-latest"]}
keyRequired={true}
description="Claude models from Anthropic"
baseUrl="https://api.anthropic.com/v1"
/>

<ProviderCard
name="Google Gemini"
models={["gemini-2.0-flash", "gemini-2.5-flash"]}
keyRequired={true}
description="Gemini models through Google AI API"
baseUrl="https://generativelanguage.googleapis.com/v1beta"
/>

<ProviderCard
name="OpenRouter"
models={["openai/gpt-4o-mini", "anthropic/claude-3.5-haiku", "google/gemini-2.0-flash-001"]}
keyRequired={true}
description="Many models through one OpenAI-compatible API"
baseUrl="https://openrouter.ai/api/v1"
/>

<ProviderCard
name="Custom OpenAI-compatible"
models={["(any)"]}
keyRequired={false}
description="Any endpoint that speaks the OpenAI chat completions API"
baseUrl="(user defined)"
/>

<ProviderCard
name="Ollama (local)"
models={["llama3.2", "qwen2.5:7b"]}
keyRequired={false}
description="A local model running on this computer"
baseUrl="http://localhost:11434/v1"
/>

## Key Handling

- **Stored**: Only in browser `localStorage` (`jingo.aiConfig.v1`)
- **Transmission**: Sent per request to local Next.js server → forwarded to provider
- **Never**: Written to SQLite, files, logs, or backups
- **Redaction**: Provider errors scrubbed of keys before display
- **Cleanup**: "Remove saved settings" in Settings clears `localStorage`

## Voice Settings

- **Stored**: `localStorage["jingo.voice.v1"]` (non-sensitive)
- **Content**: Selected speech synthesis voice preference
- **"Auto (system)"**: Clears preference, uses browser default `en-IN` voice

## Next Steps

<NextSteps>
  <NextStep href="/docs/architecture" title="Architecture" description="Request flows, AI layer, database schema, progress calculations" />
  <NextStep href="/docs/api-reference" title="API Reference" description="Complete endpoint documentation" />
</NextSteps>
