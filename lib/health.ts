import { sql } from "./db";
import { safeFetch } from "./safe-fetch";

export async function isAlive(url: string) {
  try {
    const res = await safeFetch(url, 6000, { headers: { Range: "bytes=0-2047" } });
    if (!res.ok && res.status !== 206) return false;
    if (/\.m3u8(\?|$)/i.test(url)) return (await res.text()).trimStart().startsWith("#EXTM3U");
    return true;
  } catch { return false; }
}

export async function checkChannels(ids: number[]) {
  const rows = await sql`SELECT id, url FROM channels WHERE id = ANY(${ids})`;
  const results = await Promise.all(rows.map(async r => ({ id: r.id as number, ok: await isAlive(r.url as string) })));
  for (const r of results)
    await sql`UPDATE channels SET healthy = ${r.ok}, last_checked = NOW() WHERE id = ${r.id}`;
  return results;
}
