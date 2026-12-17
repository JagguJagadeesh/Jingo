---

title: "OpenAI"
description: "OpenAI configuration and models"
---

# OpenAI Provider

GPT models from OpenAI.

## Configuration

| Field                | Value                       |
| -------------------- | --------------------------- |
| **Provider ID**      | `openai`                    |
| **Base URL**         | `https://api.openai.com/v1` |
| **API Key Required** | Yes                         |
| **Key Format**       | `sk-...`                    |

## Supported Models

| Model          | Description                          |
| -------------- | ------------------------------------ |
| `gpt-4o-mini`  | Fast, cost-effective, great for chat |
| `gpt-4.1-mini` | Improved reasoning, efficient        |
| `gpt-4o`       | Most capable, higher cost            |

> **Tip**: Model names change often. Type the exact name from your [OpenAI dashboard](https://platform.openai.com/docs/models) if not listed.

## Setup

1. Get API key from [platform.openai.com](https://platform.openai.com)
2. In Jingo Settings: select **OpenAI**, enter model and key
3. Click **Test connection** → should show success
4. Click **Save settings**

## API Details

- **Endpoint**: `POST https://api.openai.com/v1/chat/completions`
- **Auth**: `Authorization: Bearer {key}`
- **Format**: OpenAI chat completions
- **Timeout**: 60s
- **Retry**: 1 attempt on schema validation failure

## Cost Considerations

| Model       | Input (per 1M) | Output (per 1M) |
| ----------- | -------------- | --------------- |
| gpt-4o-mini | $0.15          | $0.60           |
| gpt-4o      | $2.50          | $10.00          |

_Check OpenAI pricing page for current rates._

## Troubleshooting

| Error                                  | Fix                                              |
| -------------------------------------- | ------------------------------------------------ |
| "The AI provider rejected the API key" | Verify key at platform.openai.com, check billing |
| "Rate limit or quota exceeded"         | Wait or check usage limits                       |
| "Model not found"                      | Use exact model name from dashboard              |

## Next Steps

<NextSteps>
  <NextStep href="/docs/providers/anthropic" title="Anthropic" description="Claude models configuration" />
  <NextStep href="/docs/providers/gemini" title="Google Gemini" description="Gemini models configuration" />
</NextSteps>
