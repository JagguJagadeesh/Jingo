"use client";

import type { AiConfig, ProviderId } from "@/lib/types";
import { providerPresets } from "@/lib/ai/presets";

const CONFIG_KEY = "maatalu.aiConfig.v1";

const validProviders = new Set<ProviderId>([
  "openai",
  "anthropic",
  "gemini",
  "openrouter",
  "custom",
  "ollama",
]);

export function normalizeConfig(config: AiConfig): AiConfig {
  const preset = providerPresets[config.provider];
  return {
    provider: config.provider,
    model: config.model.trim(),
    apiKey: config.apiKey.trim(),
    baseUrl: (config.baseUrl?.trim() || preset.baseUrl).replace(/\/+$/, ""),
  };
}

export function loadAiConfig(): AiConfig | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AiConfig>;
    if (!parsed.provider || !validProviders.has(parsed.provider as ProviderId)) return null;
    return normalizeConfig({
      provider: parsed.provider as ProviderId,
      model: typeof parsed.model === "string" ? parsed.model : "",
      apiKey: typeof parsed.apiKey === "string" ? parsed.apiKey : "",
      baseUrl: typeof parsed.baseUrl === "string" ? parsed.baseUrl : undefined,
    });
  } catch {
    return null;
  }
}

export function saveAiConfig(config: AiConfig): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(CONFIG_KEY, JSON.stringify(normalizeConfig(config)));
    return true;
  } catch {
    return false;
  }
}

export function clearAiConfig(): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.removeItem(CONFIG_KEY);
    return true;
  } catch {
    return false;
  }
}

function isValidBaseUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function configIsUsable(config: AiConfig | null): config is AiConfig {
  if (!config) return false;
  if (!config.model.trim()) return false;
  const preset = providerPresets[config.provider];
  const baseUrl = config.baseUrl?.trim() || preset.baseUrl;
  if (!isValidBaseUrl(baseUrl)) return false;
  if (preset.requiresKey && !config.apiKey.trim()) return false;
  return true;
}
