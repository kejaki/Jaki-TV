import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { checkChannels } from "@/lib/health";

export const maxDuration = 60;

// Dipanggil Vercel Cron (header Authorization: Bearer CRON_SECRET)
export async function GET(req: NextRequest) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await sql`
    SELECT id FROM channels WHERE active
    ORDER BY last_checked NULLS FIRST LIMIT 40`;
  const res = await checkChannels(rows.map(r => r.id as number));
  return NextResponse.json({ checked: res.length, dead: res.filter(r => !r.ok).length });
}
