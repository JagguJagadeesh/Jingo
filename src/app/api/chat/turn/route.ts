import { NextResponse } from "next/server";
import { z } from "zod";
import { generateTurn } from "@/shared/lib/ai/coach";
import { AiConfigSchema } from "@/shared/lib/ai/schemas";
import { addTurnMessages, getMessages, getSession } from "@/shared/lib/db";
import { errorResponse, handleRouteError, readJson } from "@/shared/lib/http";
import { getFocusContext } from "@/features/progress/lib/progress";
import { normalizeAiConfig } from "@/shared/lib/server-config";

const TurnRequestSchema = z.object({
  sessionId: z.string().min(1),
  content: z
    .string()
    .trim()
    .min(1, "Type or say something first.")
    .max(2000, "Keep each message under 2000 characters."),
  aiConfig: AiConfigSchema,
});

export async function POST(request: Request) {
  try {
    const parsed = TurnRequestSchema.safeParse(await readJson(request));
    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0]?.message ?? "Invalid message.", 400);
    }

    const { sessionId, content } = parsed.data;
    const session = getSession(sessionId);
    if (!session) return errorResponse("This session no longer exists.", 404);
    if (session.endedAt)
      return errorResponse(
        "This session has already ended. Start a new conversation to keep practising.",
        400
      );

    const config = normalizeAiConfig(parsed.data.aiConfig);
    const history = getMessages(sessionId).slice(-20);
    const focusContext = session.mode === "adaptive" ? getFocusContext() : undefined;

    const turn = await generateTurn(config, session, history, content, focusContext);

    const saved = addTurnMessages(sessionId, content, {
      content: turn.reply,
      correction: turn.correction,
      newWords: turn.newWords,
      hintTelugu: turn.hintTelugu,
      suggestedReplies: turn.suggestedReplies,
    });
    if (!saved) {
      return getSession(sessionId)
        ? errorResponse(
            "This session has already ended. Start a new conversation to keep practising.",
            400
          )
        : errorResponse("This session no longer exists.", 404);
    }

    return NextResponse.json(saved);
  } catch (error) {
    return handleRouteError(error);
  }
}
