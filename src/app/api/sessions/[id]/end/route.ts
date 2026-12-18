import { NextResponse } from "next/server";
import { z } from "zod";
import { fallbackSummary, generateSummary } from "@/shared/lib/ai/coach";
import { AiError } from "@/shared/lib/ai/providers";
import { AiConfigSchema } from "@/shared/lib/ai/schemas";
import { normalizeAiConfig } from "@/shared/lib/ai-config";
import { endSession, getMessages, getSession } from "@/shared/lib/db";
import { MAX_SESSION_SECONDS } from "@/shared/lib/format";
import { errorResponse, handleRouteError, parseBody } from "@/shared/lib/http";

const EndRequestSchema = z.object({
  aiConfig: AiConfigSchema.optional(),
  durationSeconds: z.coerce.number().int().min(0).max(MAX_SESSION_SECONDS).optional(),
});

// The endpoint documents that the body may be empty or {}.
const EndBodySchema = z.preprocess((value) => value ?? {}, EndRequestSchema);

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const { aiConfig, durationSeconds: requestedSeconds } = await parseBody(
      request,
      EndBodySchema,
      "Invalid request."
    );

    const session = getSession(id);
    if (!session) return errorResponse("This session no longer exists.", 404);

    if (session.endedAt) {
      return NextResponse.json({ session });
    }

    const messages = getMessages(id);
    const secondsSinceStart = Math.round(
      (Date.now() - new Date(session.startedAt).getTime()) / 1000
    );
    const durationSeconds = Math.min(
      MAX_SESSION_SECONDS,
      Math.max(0, requestedSeconds ?? Math.min(secondsSinceStart, MAX_SESSION_SECONDS))
    );

    let result = fallbackSummary(messages);
    let warning: string | undefined;

    const hasUserTurns = messages.some((message) => message.role === "user");
    if (aiConfig && hasUserTurns) {
      try {
        result = await generateSummary(normalizeAiConfig(aiConfig), session, messages);
      } catch (error) {
        warning =
          error instanceof AiError
            ? `The AI review was not available: ${error.message}`
            : "The AI review was not available. A simple recap was saved instead.";
      }
    }

    const updated = endSession(id, {
      durationSeconds,
      summary: result.summary,
      rating: result.rating,
    });

    return NextResponse.json({ session: updated, warning });
  } catch (error) {
    return handleRouteError(error);
  }
}
