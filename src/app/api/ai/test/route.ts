import { NextResponse } from "next/server";
import { z } from "zod";
import { testAiConnection } from "@/shared/lib/ai/providers";
import { AiConfigSchema } from "@/shared/lib/ai/schemas";
import { errorResponse, handleRouteError, readJson } from "@/shared/lib/http";
import { normalizeAiConfig } from "@/shared/lib/server-config";

const RequestSchema = z.object({
  aiConfig: AiConfigSchema,
});

export async function POST(request: Request) {
  try {
    const parsed = RequestSchema.safeParse(await readJson(request));
    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0]?.message ?? "Add your AI settings first.", 400);
    }
    const config = normalizeAiConfig(parsed.data.aiConfig);
    const message = await testAiConnection(config);
    return NextResponse.json({ ok: true, message });
  } catch (error) {
    return handleRouteError(error);
  }
}
