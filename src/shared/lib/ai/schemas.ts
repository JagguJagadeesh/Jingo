import { z } from "zod";

import type { ErrorCategory, EstimatedLevel } from "@/shared/lib/types";

export const providerIds = [
  "openai",
  "anthropic",
  "gemini",
  "openrouter",
  "custom",
  "ollama",
] as const;

export const AiConfigSchema = z.object({
  provider: z.enum(providerIds),
  model: z.string().trim().min(1, "Choose or enter a model name."),
  apiKey: z.string().trim().optional().default(""),
  baseUrl: z.string().trim().optional().default(""),
});

export const errorCategories: [ErrorCategory, ...ErrorCategory[]] = [
  "grammar",
  "vocabulary",
  "word_order",
  "articles",
  "prepositions",
  "tense",
  "spelling",
  "politeness",
  "other",
];

export const CorrectionSchema = z.object({
  original: z.string().trim().min(1),
  corrected: z.string().trim().min(1),
  explanationTelugu: z.string().trim().min(1),
  category: z.enum(errorCategories),
});

export const NewWordSchema = z.object({
  term: z.string().trim().min(1),
  meaningTelugu: z.string().trim().min(1),
  example: z.string().trim().default(""),
});

export const TurnSchema = z.object({
  reply: z.string().trim().min(1),
  correction: CorrectionSchema.nullable().optional().default(null),
  hintTelugu: z
    .string()
    .nullish()
    .transform((value) => (value && value.trim() ? value.trim() : null)),
  newWords: z
    .array(NewWordSchema)
    .optional()
    .default([])
    .transform((words) => words.slice(0, 3)),
  suggestedReplies: z
    .array(z.string().trim().min(1))
    .optional()
    .default([])
    .transform((replies) => replies.slice(0, 3)),
});

export const OpeningSchema = z.object({
  reply: z.string().trim().min(1),
  suggestedReplies: z
    .array(z.string().trim().min(1))
    .optional()
    .default([])
    .transform((replies) => replies.slice(0, 3)),
});

export const HintSchema = z.object({
  hintTelugu: z.string().trim().min(1),
});

function toEstimatedLevel(value: string): EstimatedLevel {
  const upper = value.toUpperCase();
  const found = (["A1", "A2", "B1", "B2", "C1"] as const).find((level) => upper.includes(level));
  return found ?? "A2";
}

export const RatingSchema = z.object({
  grammar: z.coerce.number().int().min(1).max(5),
  vocabulary: z.coerce.number().int().min(1).max(5),
  fluency: z.coerce.number().int().min(1).max(5),
  task: z.coerce.number().int().min(1).max(5),
  estimatedLevel: z.string().transform(toEstimatedLevel),
  comment: z.string().trim().min(1),
});

export const SummarySchema = z.object({
  summary: z.string().trim().min(1),
  strengths: z
    .array(z.string().trim().min(1))
    .optional()
    .default([])
    .transform((items) => items.slice(0, 4)),
  focusAreas: z
    .array(z.string().trim().min(1))
    .optional()
    .default([])
    .transform((items) => items.slice(0, 4)),
  rating: RatingSchema.nullable().optional().default(null),
});

export const TestSchema = z.object({
  ok: z.boolean().optional(),
  message: z.string().optional(),
});
