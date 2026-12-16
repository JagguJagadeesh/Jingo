import { NextResponse } from "next/server";

import { getProgressData } from "@/lib/progress";
import { handleRouteError } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(getProgressData());
  } catch (error) {
    return handleRouteError(error);
  }
}
