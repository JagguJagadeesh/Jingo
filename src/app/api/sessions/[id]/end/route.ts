import { NextResponse } from "next/server";
import { z } from "zod";
import { fallbackSummary, generateSummary } from "@/shared/lib/ai/coach";
import { AiError } from "@/shared/lib/ai/providers";
import { AiConfigSchema } from "@/shared/lib/ai/schemas";
import { endSession, getMessages, getSession } from "@/shared/lib/db";
import { errorResponse, handleRouteError, readJson } from "@/shared/lib/http";
import { normalizeAiConfig } from "@/shared/lib/server-config";

const EndRequestSchema = z.object({
  aiConfig: AiConfigSchema.optional(),
  durationSeconds: z.coerce
    .number()
    .int()
    .min(0)
    .max(4 * 3600)
    .optional(),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const parsed = EndRequestSchema.safeParse((await readJson(request)) ?? {});
    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0]?.message ?? "Invalid request.", 400);
    }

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
      4 * 3600,
      Math.max(0, parsed.data.durationSeconds ?? Math.min(secondsSinceStart, 4 * 3600))
    );

    let result = fallbackSummary(messages);
    let warning: string | undefined;

    const hasUserTurns = messages.some((message) => message.role === "user");
    if (parsed.data.aiConfig && hasUserTurns) {
      try {
        result = await generateSummary(normalizeAiConfig(parsed.data.aiConfig), session, messages);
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
