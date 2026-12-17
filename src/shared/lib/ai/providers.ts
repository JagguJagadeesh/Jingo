import { providerPresets } from "@/shared/lib/ai/presets";
import { buildTestPrompt, buildTestSystem } from "@/shared/lib/ai/prompts";
import { TestSchema } from "@/shared/lib/ai/schemas";
import type { AiConfig } from "@/shared/lib/types";

export class AiError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.name = "AiError";
    this.status = status;
  }
}

const REQUEST_TIMEOUT_MS = 60_000;

function resolveBaseUrl(config: AiConfig): string {
  const preset = providerPresets[config.provider];
  const baseUrl = (config.baseUrl?.trim() || preset.baseUrl).trim().replace(/\/+$/, "");
  if (!baseUrl) {
    throw new AiError("Add the provider's base URL in Settings.", 400);
  }
  let parsed: URL;
  try {
    parsed = new URL(baseUrl);
  } catch {
    throw new AiError(
      "Enter a valid base URL in Settings (for example https://api.openai.com/v1).",
      400
    );
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new AiError("The base URL must start with http:// or https://.", 400);
  }
  return baseUrl;
}

function redact(text: string, apiKey: string): string {
  let safe = text;
  if (apiKey && apiKey.length >= 6) {
    safe = safe.split(apiKey).join("[redacted]");
  }
  safe = safe.replace(/\b(?:sk|AIza|gsk|xai|or)-[A-Za-z0-9_-]{8,}\b/g, "[redacted]");
  return safe.slice(0, 500);
}

function providerErrorMessage(status: number, body: string, apiKey: string): string {
  let detail = body;
  try {
    const parsed = JSON.parse(body) as {
      error?: { message?: string; type?: string } | string;
      message?: string;
    };
    if (typeof parsed.error === "string") detail = parsed.error;
    else if (parsed.error && typeof parsed.error.message === "string")
      detail = parsed.error.message;
    else if (typeof parsed.message === "string") detail = parsed.message;
  } catch {
    // The body was not JSON; keep the raw text.
  }
  const safeDetail = redact(detail, apiKey).trim();

  if (status === 401 || status === 403) {
    return "The AI provider rejected the API key. Check it in Settings and try again.";
  }
  if (status === 429) {
    return "The AI provider says the rate limit or quota is exceeded. Wait a little or check your plan.";
  }
  if (status === 404) {
    return "The model or endpoint was not found. Check the model name and base URL in Settings.";
  }
  if (status >= 500) {
    return "The AI provider is having trouble right now. Please try again in a moment.";
  }
  if (safeDetail) return `The AI provider returned an error (${status}): ${safeDetail}`;
  return `The AI provider returned an error (${status}).`;
}

async function readOrThrow(response: Response, apiKey: string): Promise<string> {
  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new AiError(
      providerErrorMessage(response.status, body, apiKey),
      response.status === 429 ? 429 : 502
    );
  }
  return response.text();
}

function extractOpenAiContent(payload: unknown): string {
  const data = payload as {
    choices?: Array<{
      message?: {
        content?: string | Array<{ type?: string; text?: string }>;
        refusal?: string | null;
      };
    }>;
  };
  const message = data.choices?.[0]?.message;
  if (!message) return "";
  if (typeof message.content === "string") return message.content;
  if (Array.isArray(message.content)) {
    return message.content
      .map((part) => (typeof part === "string" ? part : (part?.text ?? "")))
      .join("");
  }
  return message.refusal ?? "";
}

function extractAnthropicContent(payload: unknown): string {
  const data = payload as { content?: Array<{ type?: string; text?: string }> };
  return (data.content ?? [])
    .filter((block) => block.type === "text" || typeof block.text === "string")
    .map((block) => block.text ?? "")
    .join("");
}

function extractGeminiContent(payload: unknown): string {
  const data = payload as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> }; finishReason?: string }>;
    promptFeedback?: { blockReason?: string };
  };
  if (data.promptFeedback?.blockReason) {
    throw new AiError("The AI provider blocked this request. Try rephrasing it.", 502);
  }
  const candidate = data.candidates?.[0];
  return (candidate?.content?.parts ?? []).map((part) => part.text ?? "").join("");
}

function networkError(error: unknown, apiKey: string): AiError {
  if (error instanceof AiError) return error;
  if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) {
    return new AiError("The AI request timed out. Try again, or choose a faster model.", 504);
  }
  if (error instanceof Error && error.message === "fetch failed") {
    return new AiError(
      "Could not reach the AI provider. Check your internet connection and the base URL in Settings.",
      502
    );
  }
  return new AiError(
    redact(error instanceof Error ? error.message : "Unknown AI error.", apiKey),
    502
  );
}

async function callOpenAiCompatible(
  config: AiConfig,
  system: string,
  prompt: string,
  apiKey: string,
  baseUrl: string
): Promise<string> {
  if (!baseUrl) {
    throw new AiError("Add the provider's base URL in Settings.", 400);
  }
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
  if (config.provider === "openrouter") {
    headers["HTTP-Referer"] = "http://localhost:3000";
    headers["X-Title"] = "Jingo";
  }

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: config.model,
      messages: [
        { role: "system", content: system },
        { role: "user", content: prompt },
      ],
      stream: false,
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  const raw = await readOrThrow(response, apiKey);
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    throw new AiError("The AI provider returned an unexpected response.", 502);
  }
  const content = extractOpenAiContent(payload);
  if (!content.trim())
    throw new AiError("The AI provider returned an empty response. Please try again.", 502);
  return content;
}

async function callAnthropic(
  config: AiConfig,
  system: string,
  prompt: string,
  maxTokens: number,
  apiKey: string,
  baseUrl: string
): Promise<string> {
  if (!apiKey) throw new AiError("Add your Anthropic API key in Settings.", 400);
  const response = await fetch(`${baseUrl}/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: config.model,
      max_tokens: maxTokens,
      temperature: 0.6,
      system,
      messages: [{ role: "user", content: prompt }],
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  const raw = await readOrThrow(response, apiKey);
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    throw new AiError("The AI provider returned an unexpected response.", 502);
  }
  const content = extractAnthropicContent(payload);
  if (!content.trim())
    throw new AiError("The AI provider returned an empty response. Please try again.", 502);
  return content;
}

async function callGemini(
  config: AiConfig,
  system: string,
  prompt: string,
  maxTokens: number,
  apiKey: string,
  baseUrl: string
): Promise<string> {
  if (!apiKey) throw new AiError("Add your Gemini API key in Settings.", 400);
  const model = config.model.replace(/^models\//, "");
  const response = await fetch(`${baseUrl}/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.7, maxOutputTokens: maxTokens },
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  const raw = await readOrThrow(response, apiKey);
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    throw new AiError("The AI provider returned an unexpected response.", 502);
  }
  const content = extractGeminiContent(payload);
  if (!content.trim())
    throw new AiError("The AI provider returned an empty response. Please try again.", 502);
  return content;
}

export async function generateJson(
  config: AiConfig,
  input: { system: string; prompt: string; maxTokens?: number }
): Promise<string> {
  const preset = providerPresets[config.provider];
  const apiKey = config.apiKey.trim();

  if (!config.model.trim()) throw new AiError("Choose or enter a model name in Settings.", 400);
  if (preset.requiresKey && !apiKey) {
    throw new AiError(`Add your ${preset.label} API key in Settings.`, 400);
  }
  const baseUrl = resolveBaseUrl(config);

  try {
    if (config.provider === "anthropic") {
      return await callAnthropic(
        config,
        input.system,
        input.prompt,
        input.maxTokens ?? 900,
        apiKey,
        baseUrl
      );
    }
    if (config.provider === "gemini") {
      return await callGemini(
        config,
        input.system,
        input.prompt,
        input.maxTokens ?? 900,
        apiKey,
        baseUrl
      );
    }
    return await callOpenAiCompatible(config, input.system, input.prompt, apiKey, baseUrl);
  } catch (error) {
    throw networkError(error, apiKey);
  }
}

export function parseJsonObject(raw: string): Record<string, unknown> {
  let text = raw.replace(/^\uFEFF/, "").trim();
  if (text.startsWith("```")) {
    text = text
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();
  }
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new AiError("The AI returned a response that was not valid JSON. Please try again.", 502);
  }
  const candidate = text.slice(start, end + 1);
  try {
    const parsed = JSON.parse(candidate);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Not an object");
    }
    return parsed as Record<string, unknown>;
  } catch {
    throw new AiError("The AI returned a response that was not valid JSON. Please try again.", 502);
  }
}

export async function testAiConnection(config: AiConfig): Promise<string> {
  const raw = await generateJson(config, {
    system: buildTestSystem(),
    prompt: buildTestPrompt(),
    maxTokens: 120,
  });
  const parsed = TestSchema.safeParse(parseJsonObject(raw));
  if (parsed.success) {
    return parsed.data.message?.trim() || "Connected successfully.";
  }
  return "Connected successfully.";
}
