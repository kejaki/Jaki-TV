import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

export async function GET() {
  return NextResponse.json(await sql`SELECT * FROM channels ORDER BY grp, sort_order, name`);
}

export async function POST(req: NextRequest) {
  const b = await req.json();
  if (!b.name || !/^https?:\/\//i.test(b.url ?? ""))
    return NextResponse.json({ error: "name dan url (http/https) wajib" }, { status: 400 });
  const rows = await sql`
    INSERT INTO channels (name, url, logo, grp, tvg_id, sort_order)
    VALUES (${b.name}, ${b.url}, ${b.logo ?? null}, ${b.grp || "Lainnya"}, ${b.tvg_id ?? null}, ${b.sort_order ?? 0})
    ON CONFLICT (url) DO NOTHING RETURNING *`;
  if (!rows.length) return NextResponse.json({ error: "URL sudah ada" }, { status: 409 });
  return NextResponse.json(rows[0], { status: 201 });
}
