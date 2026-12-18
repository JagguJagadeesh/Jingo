import { NextResponse } from "next/server";
import { z } from "zod";
import { testAiConnection } from "@/shared/lib/ai/providers";
import { AiConfigSchema } from "@/shared/lib/ai/schemas";
import { normalizeAiConfig } from "@/shared/lib/ai-config";
import { handleRouteError, parseBody } from "@/shared/lib/http";

const RequestSchema = z.object({
  aiConfig: AiConfigSchema,
});

export async function POST(request: Request) {
  try {
    const { aiConfig } = await parseBody(request, RequestSchema, "Add your AI settings first.");
    const config = normalizeAiConfig(aiConfig);
    const message = await testAiConnection(config);
    return NextResponse.json({ ok: true, message });
  } catch (error) {
    return handleRouteError(error);
  }
}
