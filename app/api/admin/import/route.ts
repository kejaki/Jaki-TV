import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { parseM3U } from "@/lib/m3u";
import { safeFetch } from "@/lib/safe-fetch";

export const maxDuration = 30;

// Body: { url: "https://.../list.m3u" }  atau  { text: "#EXTM3U ..." }
export async function POST(req: NextRequest) {
  const { url, text } = await req.json();
  let content: string = text ?? "";
  try {
    if (!content && url) {
      const res = await safeFetch(url, 20000);
      if (!res.ok) return NextResponse.json({ error: `Sumber balas ${res.status}` }, { status: 400 });
      content = await res.text();
    }
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
  const items = parseM3U(content).slice(0, 5000);
  if (!items.length) return NextResponse.json({ error: "Tidak ada channel valid" }, { status: 400 });

  const rows = await sql`
    INSERT INTO channels (name, url, logo, grp, tvg_id)
    SELECT * FROM unnest(
      ${items.map(i => i.name)}::text[], ${items.map(i => i.url)}::text[],
      ${items.map(i => i.logo || null)}::text[], ${items.map(i => i.grp)}::text[],
      ${items.map(i => i.tvg_id || null)}::text[])
    ON CONFLICT (url) DO NOTHING RETURNING id`;
  return NextResponse.json({ parsed: items.length, inserted: rows.length, skipped: items.length - rows.length });
}
