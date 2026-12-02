import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { toM3U } from "@/lib/m3u";

// Playlist M3U hasil kelola admin: bisa langsung dipasang di TiviMate / VLC / IPTV Smarters
export async function GET(req: NextRequest) {
  const need = process.env.PLAYLIST_TOKEN;
  if (need && req.nextUrl.searchParams.get("token") !== need)
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const rows = await sql`
    SELECT name, url, logo, grp, tvg_id FROM channels
    WHERE active AND healthy IS NOT FALSE ORDER BY grp, sort_order, name`;
  return new NextResponse(toM3U(rows as any), {
    headers: { "Content-Type": "audio/x-mpegurl; charset=utf-8", "Cache-Control": "s-maxage=60" },
  });
}
