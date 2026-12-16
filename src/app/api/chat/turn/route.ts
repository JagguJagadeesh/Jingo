import { NextResponse } from "next/server";
import { z } from "zod";

import { addMessage, getMessages, getSession } from "@/lib/db";
import { getFocusContext } from "@/lib/progress";
import { AiConfigSchema } from "@/lib/ai/schemas";
import { generateTurn } from "@/lib/ai/coach";
import { errorResponse, handleRouteError, readJson } from "@/lib/http";
import { normalizeAiConfig } from "@/lib/server-config";

const TurnRequestSchema = z.object({
  sessionId: z.string().min(1),
  content: z.string().trim().min(1, "Type or say something first.").max(2000, "Keep each message under 2000 characters."),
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
    if (session.endedAt) return errorResponse("This session has already ended. Start a new conversation to keep practising.", 400);

    const config = normalizeAiConfig(parsed.data.aiConfig);
    const history = getMessages(sessionId).slice(-20);
    const focusContext = session.mode === "adaptive" ? getFocusContext() : undefined;

    const turn = await generateTurn(config, session, history, content, focusContext);

    const userMessage = addMessage({
      sessionId,
      role: "user",
      content,
    });
    const assistantMessage = addMessage({
      sessionId,
      role: "assistant",
      content: turn.reply,
      correction: turn.correction,
      newWords: turn.newWords,
      hintTelugu: turn.hintTelugu,
      suggestedReplies: turn.suggestedReplies,
    });

    return NextResponse.json({ userMessage, assistantMessage });
  } catch (error) {
    return handleRouteError(error);
  }
}
