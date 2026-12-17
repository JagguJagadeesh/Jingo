import type { AiConfig, ErrorCategory, Level, Mode, ProviderId } from "@/shared/lib/types";

export interface ProviderPreset {
  id: ProviderId;
  label: string;
  description: string;
  baseUrl: string;
  models: string[];
  requiresKey: boolean;
  keyHint?: string;
}

export const providerPresets: Record<ProviderId, ProviderPreset> = {
  openai: {
    id: "openai",
    label: "OpenAI",
    description: "GPT models from OpenAI.",
    baseUrl: "https://api.openai.com/v1",
    models: ["gpt-4o-mini", "gpt-4.1-mini", "gpt-4o"],
    requiresKey: true,
    keyHint: "Get a key at platform.openai.com",
  },
  anthropic: {
    id: "anthropic",
    label: "Anthropic",
    description: "Claude models from Anthropic.",
    baseUrl: "https://api.anthropic.com/v1",
    models: ["claude-3-5-haiku-latest", "claude-3-5-sonnet-latest"],
    requiresKey: true,
    keyHint: "Get a key at console.anthropic.com",
  },
  gemini: {
    id: "gemini",
    label: "Google Gemini",
    description: "Gemini models through the Google AI API.",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta",
    models: ["gemini-2.0-flash", "gemini-2.5-flash"],
    requiresKey: true,
    keyHint: "Get a key at aistudio.google.com",
  },
  openrouter: {
    id: "openrouter",
    label: "OpenRouter",
    description: "Many models through one OpenAI-compatible API.",
    baseUrl: "https://openrouter.ai/api/v1",
    models: ["openai/gpt-4o-mini", "anthropic/claude-3.5-haiku", "google/gemini-2.0-flash-001"],
    requiresKey: true,
    keyHint: "Get a key at openrouter.ai",
  },
  custom: {
    id: "custom",
    label: "Custom OpenAI-compatible",
    description: "Any endpoint that speaks the OpenAI chat completions API.",
    baseUrl: "",
    models: [],
    requiresKey: false,
    keyHint:
      "Optional — many custom endpoints need no key. Leave empty if your endpoint allows it.",
  },
  ollama: {
    id: "ollama",
    label: "Ollama (local)",
    description: "A local model running on this computer.",
    baseUrl: "http://localhost:11434/v1",
    models: ["llama3.2", "qwen2.5:7b"],
    requiresKey: false,
    keyHint: "No key needed. Start Ollama and make sure the model is pulled.",
  },
};

export const providerOrder: ProviderId[] = [
  "openai",
  "anthropic",
  "gemini",
  "openrouter",
  "custom",
  "ollama",
];

export const defaultAiConfig: AiConfig = {
  provider: "openai",
  model: "gpt-4o-mini",
  apiKey: "",
  baseUrl: providerPresets.openai.baseUrl,
};

export const modeLabels: Record<Mode, string> = {
  free: "Free talk",
  roleplay: "Roleplay",
  guided: "Guided topic",
  adaptive: "Smart practice",
};

export const levelLabels: Record<Level, string> = {
  beginner: "Beginner · A1–A2",
  intermediate: "Intermediate · B1",
  advanced: "Advanced · B2+",
};

export const categoryLabels: Record<ErrorCategory, string> = {
  grammar: "Grammar",
  vocabulary: "Vocabulary",
  word_order: "Word order",
  articles: "Articles (a / an / the)",
  prepositions: "Prepositions",
  tense: "Tense",
  spelling: "Spelling",
  politeness: "Politeness",
  other: "Other",
};

export const roleplayTopics = [
  "Job interview",
  "Phone call",
  "At a shop",
  "Doctor's visit",
  "Travel & directions",
  "Workplace small talk",
  "At a restaurant",
];

export const guidedTopics = [
  "Introduce yourself",
  "Your daily routine",
  "Your work",
  "Weekend plans",
  "Food & family",
  "Asking for help",
];

export function topicForMode(mode: Mode, currentTopic: string): string {
  if (mode === "free") return "Everyday conversation";
  if (mode === "adaptive") return "AI-selected practice";
  if (mode === "roleplay") {
    return roleplayTopics.includes(currentTopic) ? currentTopic : roleplayTopics[0];
  }
  return guidedTopics.includes(currentTopic) ? currentTopic : guidedTopics[0];
}
