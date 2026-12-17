import { NextResponse } from "next/server";

import { deleteSession, getMessages, getSession } from "@/shared/lib/db";
import { errorResponse, handleRouteError } from "@/shared/lib/http";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const session = getSession(id);
    if (!session) return errorResponse("Session not found.", 404);
    return NextResponse.json({ session, messages: getMessages(id) });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const session = getSession(id);
    if (!session) return errorResponse("Session not found.", 404);
    deleteSession(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
