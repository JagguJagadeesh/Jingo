import { NextResponse } from "next/server";
import { z } from "zod";
import { getFocusContext } from "@/features/progress/lib/progress";
import { generateOpening } from "@/shared/lib/ai/coach";
import { fallbackOpening } from "@/shared/lib/ai/prompts";
import { AiError } from "@/shared/lib/ai/providers";
import { AiConfigSchema } from "@/shared/lib/ai/schemas";
import { normalizeAiConfig } from "@/shared/lib/ai-config";
import { addMessage, createSession, getMessages, getSession } from "@/shared/lib/db";
import { handleRouteError, parseBody } from "@/shared/lib/http";

const CreateSessionSchema = z.object({
  mode: z.enum(["free", "roleplay", "guided", "adaptive"]),
  level: z.enum(["beginner", "intermediate", "advanced"]),
  topic: z.string().trim().min(1).max(80),
  aiConfig: AiConfigSchema.optional(),
});

export async function POST(request: Request) {
  try {
    const { mode, level, topic, aiConfig } = await parseBody(
      request,
      CreateSessionSchema,
      "Invalid session details."
    );

    const session = createSession({ mode, level, topic });
    const focusContext = mode === "adaptive" ? getFocusContext() : undefined;

    let opening = fallbackOpening(mode, topic);
    let suggestedReplies: string[] = [];
    let warning: string | undefined;

    if (aiConfig) {
      try {
        const config = normalizeAiConfig(aiConfig);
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
