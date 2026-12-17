import { NextResponse } from "next/server";
import { z } from "zod";
import { generateOpening } from "@/shared/lib/ai/coach";
import { AiError } from "@/shared/lib/ai/providers";
import { AiConfigSchema } from "@/shared/lib/ai/schemas";
import { addMessage, createSession, getMessages, getSession } from "@/shared/lib/db";
import { errorResponse, handleRouteError, readJson } from "@/shared/lib/http";
import { getFocusContext } from "@/features/progress/lib/progress";
import { normalizeAiConfig } from "@/shared/lib/server-config";
import type { Mode } from "@/shared/lib/types";

const CreateSessionSchema = z.object({
  mode: z.enum(["free", "roleplay", "guided", "adaptive"]),
  level: z.enum(["beginner", "intermediate", "advanced"]),
  topic: z.string().trim().min(1).max(80),
  aiConfig: AiConfigSchema.optional(),
});

const roleplayOpenings: Record<string, string> = {
  "Job interview":
    "Good morning, thanks for coming in. To start, could you tell me a little about yourself?",
  "Phone call": "Hello, this is the front desk. How can I help you today?",
  "At a shop": "Hi there! Welcome in. Are you looking for anything in particular today?",
  "Doctor's visit": "Hello, please have a seat. What brings you in today?",
  "Travel & directions": "You look a little lost. Where are you trying to go?",
  "Workplace small talk": "Morning! How was your weekend?",
  "At a restaurant": "Good evening, welcome! Can I start you off with something to drink?",
};

const guidedOpenings: Record<string, string> = {
  "Introduce yourself":
    "Let's start easy: could you introduce yourself and tell me a little about what you do?",
  "Your daily routine": "What does a typical morning look like for you?",
  "Your work": "What do you do at work, and which part do you enjoy most?",
  "Weekend plans": "What are you planning to do this weekend?",
  "Food & family": "What is a favourite meal you enjoy with your family?",
  "Asking for help":
    "Imagine you need help finding something nearby. What would you say to someone?",
};

function defaultOpening(mode: Mode, topic: string): string {
  if (mode === "roleplay") {
    return (
      roleplayOpenings[topic] ??
      `Hello! I'm here for the "${topic}" situation. What would you like to do first?`
    );
  }
  if (mode === "guided") {
    return (
      guidedOpenings[topic] ??
      `Let's talk about ${topic}. What is the first thing that comes to mind?`
    );
  }
  if (mode === "adaptive") {
    return "Let's have a relaxed conversation. How has your day been so far?";
  }
  return "Hi! I'm ready for our conversation. What would you like to talk about today?";
}

export async function POST(request: Request) {
  try {
    const parsed = CreateSessionSchema.safeParse(await readJson(request));
    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0]?.message ?? "Invalid session details.", 400);
    }

    const { mode, level, topic } = parsed.data;
    const session = createSession({ mode, level, topic });
    const focusContext = mode === "adaptive" ? getFocusContext() : undefined;

    let opening = defaultOpening(mode, topic);
    let suggestedReplies: string[] = [];
    let warning: string | undefined;

    if (parsed.data.aiConfig) {
      try {
        const config = normalizeAiConfig(parsed.data.aiConfig);
        const result = await generateOpening(config, session, focusContext);
        opening = result.reply;
        suggestedReplies = result.suggestedReplies;
      } catch (error) {
        warning =
          error instanceof AiError
            ? `The AI could not create an opening line: ${error.message}`
            : "The AI could not create an opening line. You can still try chatting.";
      }
    }

    addMessage({
      sessionId: session.id,
      role: "assistant",
      content: opening,
      suggestedReplies,
    });

    return NextResponse.json({
      session: getSession(session.id),
      messages: getMessages(session.id),
      warning,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
