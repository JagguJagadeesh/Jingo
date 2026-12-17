import { NextResponse } from "next/server";
import { handleRouteError } from "@/lib/http";
import { getProgressData } from "@/lib/progress";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(getProgressData());
  } catch (error) {
    return handleRouteError(error);
  }
}
