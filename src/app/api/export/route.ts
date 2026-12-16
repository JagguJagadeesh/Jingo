import { NextResponse } from "next/server";

import { getAllMessages, getAllSessions, getAllVocabulary } from "@/lib/db";
import { handleRouteError } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const payload = {
      app: "Maatalu",
      version: 1,
      exportedAt: new Date().toISOString(),
      sessions: getAllSessions(),
      messages: getAllMessages(),
      vocabulary: getAllVocabulary(),
    };
    const date = new Date().toISOString().slice(0, 10);
    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="maatalu-backup-${date}.json"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
