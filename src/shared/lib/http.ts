import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { AiError } from "@/shared/lib/ai/providers";

export function errorResponse(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function handleRouteError(error: unknown) {
  if (error instanceof AiError) {
    return errorResponse(error.message, error.status);
  }
  if (error instanceof ZodError) {
    return errorResponse(error.issues[0]?.message ?? "Invalid request.", 400);
  }
  return errorResponse("Something went wrong on the local server. Please try again.", 500);
}

export async function readJson(request: Request): Promise<unknown | null> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}
