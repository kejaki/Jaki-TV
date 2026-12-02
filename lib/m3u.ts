export type ParsedChannel = { name: string; url: string; logo: string; grp: string; tvg_id: string };

export function parseM3U(text: string): ParsedChannel[] {
  const out: ParsedChannel[] = [];
  let cur: Partial<ParsedChannel> | null = null;
  const attr = (line: string, k: string) =>
    line.match(new RegExp(`${k}="([^"]*)"`, "i"))?.[1]?.trim() ?? "";

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("#EXTINF")) {
      cur = {
        name: line.slice(line.lastIndexOf(",") + 1).trim() || attr(line, "tvg-name"),
        logo: attr(line, "tvg-logo"),
        grp: attr(line, "group-title") || "Lainnya",
        tvg_id: attr(line, "tvg-id"),
      };
    } else if (!line.startsWith("#") && cur) {
      if (/^https?:\/\//i.test(line) && cur.name) out.push({ ...(cur as ParsedChannel), url: line });
      cur = null;
    }
  }
  return out;
}

export function toM3U(rows: { name: string; url: string; logo: string | null; grp: string; tvg_id: string | null }[]) {
  const esc = (s: string) => s.replace(/"/g, "'").replace(/[\r\n]/g, " ");
  return "#EXTM3U\n" + rows.map(r =>
    `#EXTINF:-1 tvg-id="${esc(r.tvg_id ?? "")}" tvg-logo="${esc(r.logo ?? "")}" group-title="${esc(r.grp)}",${esc(r.name)}\n${r.url}`
  ).join("\n") + "\n";
}
