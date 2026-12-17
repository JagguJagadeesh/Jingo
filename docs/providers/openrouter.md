---

title: "OpenRouter"
description: "Many models through one API"
---

# OpenRouter Provider

Many models through one OpenAI-compatible API.

## Configuration

| Field                | Value                          |
| -------------------- | ------------------------------ |
| **Provider ID**      | `openrouter`                   |
| **Base URL**         | `https://openrouter.ai/api/v1` |
| **API Key Required** | Yes                            |
| **Key Format**       | `sk-or-...`                    |

## Supported Models (Examples)

| Model                              | Provider  |
| ---------------------------------- | --------- |
| `openai/gpt-4o-mini`               | OpenAI    |
| `anthropic/claude-3.5-haiku`       | Anthropic |
| `google/gemini-2.0-flash-001`      | Google    |
| `meta-llama/llama-3.1-8b-instruct` | Meta      |
| `mistralai/mistral-7b-instruct`    | Mistral   |

> **Tip**: Browse all models at [openrouter.ai/models](https://openrouter.ai/models). Use the full slug (e.g., `openai/gpt-4o-mini`).

## Setup

1. Get API key from [openrouter.ai](https://openrouter.ai)
2. In Jingo Settings: select **OpenRouter**, enter model slug and key
3. Click **Test connection** → should show success
4. Click **Save settings**

## API Details

- **Endpoint**: `POST https://openrouter.ai/api/v1/chat/completions`
- **Auth**: `Authorization: Bearer {key}`
- **Headers**: Adds `HTTP-Referer: http://localhost:3000`, `X-Title: Jingo`
- **Format**: OpenAI-compatible chat completions
- **Timeout**: 60s
- **Retry**: 1 attempt on schema validation failure

## Benefits

- Single key for 100+ models
- Competitive pricing (often cheaper than direct)
- Unified API format
- Model fallback support

## Troubleshooting

| Error                                  | Fix                                        |
| -------------------------------------- | ------------------------------------------ |
| "The AI provider rejected the API key" | Verify key at openrouter.ai, check credits |
| "Model not found"                      | Use exact slug from OpenRouter models page |
| "Rate limit exceeded"                  | Check OpenRouter limits                    |

## Next Steps

<NextSteps>
  <NextStep href="/docs/providers/custom" title="Custom OpenAI-compatible" description="Any compatible endpoint" />
  <NextStep href="/docs/providers/ollama" title="Ollama (local)" description="Local models on your machine" />
</NextSteps>
