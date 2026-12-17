---

title: "Custom OpenAI-compatible"
description: "Any endpoint that speaks the OpenAI chat completions API"
---

# Custom OpenAI-compatible Provider

Any endpoint that implements the OpenAI `/chat/completions` API format.

## Configuration

| Field                | Value                                            |
| -------------------- | ------------------------------------------------ |
| **Provider ID**      | `custom`                                         |
| **Base URL**         | **Required** — prefix before `/chat/completions` |
| **API Key Required** | No (optional)                                    |
| **Key Format**       | Any (or empty)                                   |

## Base URL Format

The base URL must be the **prefix** before `/chat/completions`.

| Your Endpoint                                  | Base URL to Enter             |
| ---------------------------------------------- | ----------------------------- |
| `https://api.example.com/v1/chat/completions`  | `https://api.example.com/v1`  |
| `http://localhost:8080/v1/chat/completions`    | `http://localhost:8080/v1`    |
| `https://my-proxy.com/openai/chat/completions` | `https://my-proxy.com/openai` |

## Setup

1. In Jingo Settings: select **Custom OpenAI-compatible**
2. Enter **Base URL** (required)
3. Enter **Model** name (exact name your endpoint expects)
4. Enter **API Key** if your endpoint requires one (leave empty if not)
5. Click **Test connection** → should show success
6. Click **Save settings**

## API Details

- **Endpoint**: `{baseUrl}/chat/completions`
- **Auth**: `Authorization: Bearer {key}` (if key provided)
- **Format**: OpenAI chat completions
- **Timeout**: 60s
- **Retry**: 1 attempt on schema validation failure

## Use Cases

- **Local proxies** (e.g., LiteLLM, OpenAI proxy)
- **Self-hosted models** (vLLM, TGI, Ollama with OpenAI compatibility)
- **Enterprise gateways** with custom auth
- **Model routers** with unified API

## Requirements

Your endpoint must accept:

```json
POST /chat/completions
{
  "model": "your-model-name",
  "messages": [
    { "role": "system", "content": "..." },
    { "role": "user", "content": "..." }
  ],
  "stream": false
}
```

And return:

```json
{
  "choices": [
    {
      "message": {
        "role": "assistant",
        "content": "..."
      }
    }
  ]
}
```

## Troubleshooting

| Error                                     | Fix                                  |
| ----------------------------------------- | ------------------------------------ |
| "Add the provider's base URL in Settings" | Base URL is required for custom      |
| "Could not reach the AI provider"         | Check URL, network, endpoint running |
| "Invalid base URL"                        | Must be http:// or https:// URL      |
| "Unexpected response shape"               | Endpoint must return OpenAI format   |

## Next Steps

<NextSteps>
  <NextStep href="/docs/providers/ollama" title="Ollama (local)" description="Local models on your machine" />
  <NextStep href="/docs/development/setup" title="Development Setup" description="Requirements, install, dev server" />
</NextSteps>
