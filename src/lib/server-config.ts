import type { AiConfig, ProviderId } from "@/lib/types";
import { providerPresets } from "@/lib/ai/presets";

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
