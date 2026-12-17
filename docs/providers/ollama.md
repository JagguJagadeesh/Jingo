---

title: "Ollama (local)"
description: "Local models on your machine"
---

# Ollama Provider

Run models locally on your computer with Ollama — no API key needed, no internet required for inference.

## Configuration

| Field                | Value                       |
| -------------------- | --------------------------- |
| **Provider ID**      | `ollama`                    |
| **Base URL**         | `http://localhost:11434/v1` |
| **API Key Required** | No                          |
| **Key Format**       | (leave empty)               |

## Prerequisites

1. Install Ollama from [ollama.com](https://ollama.com)
2. Pull a model:

   ```bash
   ollama pull llama3.2
   ollama pull qwen2.5:7b
   ```
3. Start Ollama (runs on port 11434 by default):

   ```bash
   ollama serve
   ```

## Supported Models (Examples)

| Model         | Size   | Notes                   |
| ------------- | ------ | ----------------------- |
| `llama3.2`    | ~2GB   | Fast, good general chat |
| `qwen2.5:7b`  | ~4.7GB | Strong multilingual     |
| `llama3.1:8b` | ~4.7GB | Good reasoning          |
| `mistral:7b`  | ~4.1GB | Efficient               |
| `phi3:3.8b`   | ~2.3GB | Small, fast             |

> **Tip**: List local models with `ollama list`. Use exact name in Jingo Settings.

## Setup

1. Ensure Ollama is running (`ollama serve`)
2. In Jingo Settings: select **Ollama (local)**
3. Enter model name (e.g., `llama3.2`)
4. Leave **API Key** empty
5. Click **Test connection** → should show success
6. Click **Save settings**

## API Details

- **Endpoint**: `http://localhost:11434/v1/chat/completions`
- **Auth**: None required
- **Format**: OpenAI-compatible chat completions
- **Timeout**: 60s
- **Retry**: 1 attempt on schema validation failure

## Benefits

- **Free** — no API costs
- **Private** — data never leaves your machine
- **Offline** — works without internet
- **Customizable** — use any Ollama-compatible model

## Performance Tips

| Tip                        | Impact               |
| -------------------------- | -------------------- |
| Use smaller models (3B–7B) | Faster responses     |
| Keep Ollama running        | Avoids cold start    |
| SSD storage                | Faster model loading |
| Sufficient RAM             | 8GB+ for 7B models   |

## Troubleshooting

| Error                             | Fix                              |
| --------------------------------- | -------------------------------- |
| "Could not reach the AI provider" | Start Ollama: `ollama serve`     |
| "Model not found"                 | Pull model: `ollama pull <name>` |
| "Connection refused"              | Check port 11434, firewall       |
| Slow responses                    | Use smaller model, check RAM     |

## Next Steps

<NextSteps>
  <NextStep href="/docs/development/setup" title="Development Setup" description="Requirements, install, dev server" />
  <NextStep href="/docs/development/testing" title="Testing & Mock AI" description="End-to-end verification with mock provider" />
</NextSteps>
