import { NextResponse } from "next/server";
import { ZodError, type z } from "zod";

import { AiError } from "@/shared/lib/ai/providers";

export function errorResponse(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

class RequestValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RequestValidationError";
  }
}

/**
 * Reads and validates a JSON request body in one step.
 * Throws a `RequestValidationError` (mapped to 400 by `handleRouteError`)
 * with the schema's first issue message, or `fallbackMessage`.
 */
export async function parseBody<S extends z.ZodType>(
  request: Request,
  schema: S,
  fallbackMessage = "Invalid request."
): Promise<z.output<S>> {
  const parsed = schema.safeParse(await readJson(request));
  if (!parsed.success) {
    throw new RequestValidationError(parsed.error.issues[0]?.message ?? fallbackMessage);
  }
  return parsed.data;
}

export function handleRouteError(error: unknown) {
  if (error instanceof AiError) {
    return errorResponse(error.message, error.status);
  }
  if (error instanceof RequestValidationError) {
    return errorResponse(error.message, 400);
  }
  if (error instanceof ZodError) {
    return errorResponse(error.issues[0]?.message ?? "Invalid request.", 400);
  }
  // Unexpected failure: log it locally (never request bodies or keys) so
  // silent 500s are diagnosable, then return a sanitised message.
  console.error("[jingo] Unhandled API error:", error);
  return errorResponse("Something went wrong on the local server. Please try again.", 500);
}

export async function readJson(request: Request): Promise<unknown | null> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}
