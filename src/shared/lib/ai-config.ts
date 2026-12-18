import { providerPresets } from "@/shared/lib/ai/presets";
import type { AiConfig, ProviderId } from "@/shared/lib/types";

/**
 * Trims a config and fills an empty base URL from the provider preset.
 * Shared by the browser (save/normalise) and API routes (request validation).
 */
export function normalizeAiConfig(config: {
  provider: ProviderId;
  model: string;
  apiKey?: string;
  baseUrl?: string;
}): AiConfig {
  const preset = providerPresets[config.provider];
  return {
    provider: config.provider,
    model: config.model.trim(),
    apiKey: (config.apiKey ?? "").trim(),
    baseUrl: (config.baseUrl?.trim() || preset.baseUrl).replace(/\/+$/, ""),
  };
}
