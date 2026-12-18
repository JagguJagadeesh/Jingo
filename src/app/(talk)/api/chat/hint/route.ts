import { NextResponse } from "next/server";
import { z } from "zod";
import { generateHint } from "@/shared/lib/ai/coach";
import { AiConfigSchema } from "@/shared/lib/ai/schemas";
import { normalizeAiConfig } from "@/shared/lib/ai-config";
import { getRecentMessages, getSession } from "@/shared/lib/db";
import { errorResponse, handleRouteError, parseBody } from "@/shared/lib/http";

const HintRequestSchema = z.object({
  sessionId: z.string().min(1),
  aiConfig: AiConfigSchema,
});

export async function POST(request: Request) {
  try {
    const { sessionId, aiConfig } = await parseBody(
      request,
      HintRequestSchema,
      "Invalid hint request."
    );

    const session = getSession(sessionId);
    if (!session) return errorResponse("This session no longer exists.", 404);
    if (session.endedAt) return errorResponse("This session has already ended.", 400);

    const messages = getRecentMessages(session.id, 20);
    if (!messages.some((message) => message.role === "assistant")) {
      return errorResponse("Start the conversation first, then ask for a hint.", 400);
    }

    const hintTelugu = await generateHint(normalizeAiConfig(aiConfig), session, messages);
    return NextResponse.json({ hintTelugu });
  } catch (error) {
    return handleRouteError(error);
  }
}
