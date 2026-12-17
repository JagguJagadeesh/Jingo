---

title: "Google Gemini"
description: "Gemini models configuration"
---

# Google Gemini Provider

Gemini models through the Google AI API.

## Configuration

| Field                | Value                                              |
| -------------------- | -------------------------------------------------- |
| **Provider ID**      | `gemini`                                           |
| **Base URL**         | `https://generativelanguage.googleapis.com/v1beta` |
| **API Key Required** | Yes                                                |
| **Key Format**       | `AIza...`                                          |

## Supported Models

| Model              | Description        |
| ------------------ | ------------------ |
| `gemini-2.0-flash` | Fast, efficient    |
| `gemini-2.5-flash` | Improved reasoning |

> **Tip**: Check [Google AI Studio](https://aistudio.google.com) for current model names.

## Setup

1. Get API key from [aistudio.google.com](https://aistudio.google.com)
2. In Jingo Settings: select **Google Gemini**, enter model and key
3. Click **Test connection** → should show success
4. Click **Save settings**

## API Details

- **Endpoint**: `POST {baseUrl}/models/{model}:generateContent`
- **Auth**: `x-goog-api-key: {key}`
- **Format**: Gemini GenerateContent API
- **Timeout**: 60s
- **Retry**: 1 attempt on schema validation failure

## Cost Considerations

Gemini offers a generous free tier. Check [Google AI pricing](https://ai.google.dev/pricing) for current rates.

## Troubleshooting

| Error                                  | Fix                                 |
| -------------------------------------- | ----------------------------------- |
| "The AI provider rejected the API key" | Verify key at aistudio.google.com   |
| "Rate limit exceeded"                  | Wait or check quota                 |
| "Model not found"                      | Use exact model name from AI Studio |

## Next Steps

<NextSteps>
  <NextStep href="/docs/providers/openrouter" title="OpenRouter" description="Many models through one API" />
  <NextStep href="/docs/providers/custom" title="Custom OpenAI-compatible" description="Any compatible endpoint" />
</NextSteps>
