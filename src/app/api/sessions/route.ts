import { NextResponse } from "next/server";
import { z } from "zod";

import { addMessage, createSession, getMessages, getSession } from "@/lib/db";
import { getFocusContext } from "@/lib/progress";
import { AiConfigSchema } from "@/lib/ai/schemas";
import { generateOpening } from "@/lib/ai/coach";
import { AiError } from "@/lib/ai/providers";
import { errorResponse, handleRouteError, readJson } from "@/lib/http";
import { normalizeAiConfig } from "@/lib/server-config";

const CreateSessionSchema = z.object({
  mode: z.enum(["free", "roleplay", "guided", "adaptive"]),
  level: z.enum(["beginner", "intermediate", "advanced"]),
  topic: z.string().trim().min(1).max(80),
  aiConfig: AiConfigSchema.optional(),
});

function defaultOpening(mode: string, topic: string): string {
  if (mode === "roleplay") {
    return `Let's start the roleplay: ${topic}. I'll play the other person, and you can begin whenever you're ready.`;
  }
  if (mode === "guided") {
    return `Let's talk about ${topic}. What would you like to say first?`;
  }
  if (mode === "adaptive") {
    return "Let's have a conversation shaped around what you have been practising. Tell me a little about your day.";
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
