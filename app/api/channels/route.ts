import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
  const grp = req.nextUrl.searchParams.get("group")?.trim() ?? "";
  const rows = await sql`
    SELECT id, name, url, logo, grp, tvg_id FROM channels
    WHERE active AND healthy IS NOT FALSE
      AND (${q} = '' OR name ILIKE ${"%" + q + "%"})
      AND (${grp} = '' OR grp = ${grp})
    ORDER BY grp, sort_order, name`;
  return NextResponse.json(rows, { headers: { "Cache-Control": "s-maxage=60, stale-while-revalidate=300" } });
}
