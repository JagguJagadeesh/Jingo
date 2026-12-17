import { NextResponse } from "next/server";
import { z } from "zod";
import { generateHint } from "@/shared/lib/ai/coach";
import { AiConfigSchema } from "@/shared/lib/ai/schemas";
import { getMessages, getSession } from "@/shared/lib/db";
import { errorResponse, handleRouteError, readJson } from "@/shared/lib/http";
import { normalizeAiConfig } from "@/shared/lib/server-config";

const HintRequestSchema = z.object({
  sessionId: z.string().min(1),
  aiConfig: AiConfigSchema,
});

export async function POST(request: Request) {
  try {
    const parsed = HintRequestSchema.safeParse(await readJson(request));
    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0]?.message ?? "Invalid hint request.", 400);
    }

    const session = getSession(parsed.data.sessionId);
    if (!session) return errorResponse("This session no longer exists.", 404);
    if (session.endedAt) return errorResponse("This session has already ended.", 400);

    const messages = getMessages(session.id);
    if (!messages.some((message) => message.role === "assistant")) {
      return errorResponse("Start the conversation first, then ask for a hint.", 400);
    }

    const hintTelugu = await generateHint(
      normalizeAiConfig(parsed.data.aiConfig),
      session,
      messages
    );
    return NextResponse.json({ hintTelugu });
  } catch (error) {
    return handleRouteError(error);
  }
}
