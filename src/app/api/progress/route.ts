import { NextResponse } from "next/server";
import { handleRouteError } from "@/shared/lib/http";
import { getProgressData } from "@/features/progress/lib/progress";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(getProgressData());
  } catch (error) {
    return handleRouteError(error);
  }
}
