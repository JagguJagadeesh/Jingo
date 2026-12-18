import type { z } from "zod";
import { categoryLabels } from "@/shared/lib/ai/presets";
import {
  buildHintPrompt,
  buildHintSystem,
  buildOpeningPrompt,
  buildOpeningSystem,
  buildSummaryPrompt,
  buildSummarySystem,
  buildTurnPrompt,
  buildTurnSystem,
} from "@/shared/lib/ai/prompts";
import { AiError, generateJson, parseJsonObject } from "@/shared/lib/ai/providers";
import { HintSchema, OpeningSchema, SummarySchema, TurnSchema } from "@/shared/lib/ai/schemas";
import type {
  AiConfig,
  Correction,
  ErrorCategory,
  Message,
  NewWord,
  Session,
  SessionRating,
  SessionSummary,
} from "@/shared/lib/types";

export interface OpeningResult {
  reply: string;
  suggestedReplies: string[];
}

export interface TurnResult {
  reply: string;
  correction: Correction | null;
  hintTelugu: string | null;
  newWords: NewWord[];
  suggestedReplies: string[];
}

export interface SummaryResult {
  summary: SessionSummary;
  rating: SessionRating | null;
}

async function requestStructured<T>(
  config: AiConfig,
  schema: z.ZodType<T>,
  input: { system: string; prompt: string; maxTokens?: number }
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const prompt =
      attempt === 0
        ? input.prompt
        : `${input.prompt}\n\nYour previous answer was not valid for the required JSON shape. Return only the valid JSON object now.`;
    const raw = await generateJson(config, {
      system: input.system,
      prompt,
      maxTokens: input.maxTokens,
    });
    try {
      const parsed = parseJsonObject(raw);
      return schema.parse(parsed);
    } catch (error) {
      lastError = error;
    }
  }
  if (lastError instanceof AiError) throw lastError;
  throw new AiError("The AI returned an unexpected response shape. Please try again.", 502);
}

export async function generateOpening(
  config: AiConfig,
  session: Session,
  focusContext?: string
): Promise<OpeningResult> {
  const result = await requestStructured(config, OpeningSchema, {
    system: buildOpeningSystem(session, focusContext),
    prompt: buildOpeningPrompt(),
    maxTokens: 350,
  });
  return { reply: result.reply, suggestedReplies: result.suggestedReplies };
}

export async function generateTurn(
  config: AiConfig,
  session: Session,
  history: Message[],
  learnerMessage: string,
  focusContext?: string
): Promise<TurnResult> {
  const historyForPrompt = history.slice(-18);
  const result = await requestStructured(config, TurnSchema, {
    system: buildTurnSystem(session, focusContext),
    prompt: buildTurnPrompt(historyForPrompt, learnerMessage),
    maxTokens: 900,
  });

  let correction: Correction | null = result.correction
    ? {
        original: result.correction.original,
        corrected: result.correction.corrected,
        explanationTelugu: result.correction.explanationTelugu,
        category: result.correction.category as ErrorCategory,
      }
    : null;

  if (
    correction &&
    correction.original.trim().toLowerCase() === correction.corrected.trim().toLowerCase()
  ) {
    correction = null;
  }

  return {
    reply: result.reply,
    correction,
    hintTelugu: result.hintTelugu,
    newWords: result.newWords as NewWord[],
    suggestedReplies: result.suggestedReplies,
  };
}

export async function generateHint(
  config: AiConfig,
  session: Session,
  history: Message[]
): Promise<string> {
  const result = await requestStructured(config, HintSchema, {
    system: buildHintSystem(session),
    prompt: buildHintPrompt(history.slice(-12)),
    maxTokens: 250,
  });
  return result.hintTelugu;
}

export function fallbackSummary(messages: Message[]): SummaryResult {
  const turns = messages.filter((message) => message.role === "user");
  const corrections = messages
    .filter((message) => message.role === "assistant" && message.correction)
    .map((message) => message.correction as Correction);

  if (turns.length === 0) {
    return {
      summary: {
        summary: "There wasn't enough conversation to review this session yet.",
        strengths: [],
        focusAreas: ["Try saying at least a few sentences next time."],
      },
      rating: null,
    };
  }

  const counts = new Map<ErrorCategory, number>();
  for (const correction of corrections) {
    counts.set(correction.category, (counts.get(correction.category) ?? 0) + 1);
  }
  const topCategories = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([category]) => categoryLabels[category]);

  const focusAreas =
    topCategories.length > 0
      ? topCategories.map(
          (category) => `Practice ${category.toLowerCase()} in your next conversation.`
        )
      : ["Keep the conversation going and try a new topic next time."];

  return {
    summary: {
      summary: `You took ${turns.length} speaking ${turns.length === 1 ? "turn" : "turns"} in English. The AI review was not available, so this is a simple recap of your session.`,
      strengths: ["You kept practicing by speaking English."],
      focusAreas,
    },
    rating: null,
  };
}

export async function generateSummary(
  config: AiConfig,
  session: Session,
  messages: Message[]
): Promise<SummaryResult> {
  const userMessages = messages.filter((message) => message.role === "user");
  if (userMessages.length === 0) return fallbackSummary(messages);

  const result = await requestStructured(config, SummarySchema, {
    system: buildSummarySystem(session),
    prompt: buildSummaryPrompt(messages),
    maxTokens: 900,
  });

  return {
    summary: {
      summary: result.summary,
      strengths: result.strengths,
      focusAreas: result.focusAreas,
    },
    rating: result.rating
      ? {
          grammar: result.rating.grammar,
          vocabulary: result.rating.vocabulary,
          fluency: result.rating.fluency,
          task: result.rating.task,
          estimatedLevel: result.rating.estimatedLevel,
          comment: result.rating.comment,
        }
      : null,
  };
}
