---

title: "Anthropic"
description: "Claude models configuration"
---

# Anthropic Provider

Claude models from Anthropic.

## Configuration

| Field                | Value                          |
| -------------------- | ------------------------------ |
| **Provider ID**      | `anthropic`                    |
| **Base URL**         | `https://api.anthropic.com/v1` |
| **API Key Required** | Yes                            |
| **Key Format**       | `sk-ant-...`                   |

## Supported Models

| Model                      | Description            |
| -------------------------- | ---------------------- |
| `claude-3-5-haiku-latest`  | Fast, cost-effective   |
| `claude-3-5-sonnet-latest` | Most capable, balanced |

> **Tip**: Model names change often. Check the [Anthropic docs](https://docs.anthropic.com/en/docs/models-overview) for current names.

## Setup

1. Get API key from [console.anthropic.com](https://console.anthropic.com)
2. In Jingo Settings: select **Anthropic**, enter model and key
3. Click **Test connection** → should show success
4. Click **Save settings**

## API Details

- **Endpoint**: `POST https://api.anthropic.com/v1/messages`
- **Auth**: `x-api-key: {key}` + `anthropic-version: 2023-06-01`
- **Format**: Anthropic Messages API
- **Timeout**: 60s
- **Retry**: 1 attempt on schema validation failure

## Cost Considerations

| Model             | Input (per 1M) | Output (per 1M) |
| ----------------- | -------------- | --------------- |
| claude-3-5-haiku  | $0.25          | $1.25           |
| claude-3-5-sonnet | $3.00          | $15.00          |

_Check Anthropic pricing page for current rates._

## Troubleshooting

| Error                                  | Fix                                                |
| -------------------------------------- | -------------------------------------------------- |
| "The AI provider rejected the API key" | Verify key at console.anthropic.com, check billing |
| "Rate limit exceeded"                  | Wait or check usage limits                         |
| "Model not found"                      | Use exact model name from dashboard                |

## Next Steps

<NextSteps>
  <NextStep href="/docs/providers/gemini" title="Google Gemini" description="Gemini models configuration" />
  <NextStep href="/docs/providers/openrouter" title="OpenRouter" description="Many models through one API" />
</NextSteps>
