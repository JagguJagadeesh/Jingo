import { providerPresets } from "@/shared/lib/ai/presets";
import type { AiConfig, ProviderId } from "@/shared/lib/types";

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
