import { NextRequest, NextResponse } from "next/server";
import { checkChannels } from "@/lib/health";

export const maxDuration = 30;

// Body: { ids: [1,2,3] }  (maks 30 per panggilan)
export async function POST(req: NextRequest) {
  const { ids } = await req.json();
  if (!Array.isArray(ids) || !ids.length) return NextResponse.json({ error: "ids wajib" }, { status: 400 });
  return NextResponse.json(await checkChannels(ids.slice(0, 30).map(Number)));
}
