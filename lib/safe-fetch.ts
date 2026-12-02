import { lookup } from "node:dns/promises";
import net from "node:net";

function isPrivate(ip: string) {
  if (net.isIPv6(ip)) return ip === "::1" || /^(fc|fd|fe80)/i.test(ip);
  const [a, b] = ip.split(".").map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
}

// Cegah SSRF: hanya http(s) ke host publik
export async function assertPublicUrl(raw: string) {
  const u = new URL(raw);
  if (!["http:", "https:"].includes(u.protocol)) throw new Error("Protokol tidak diizinkan");
  const addrs = await lookup(u.hostname, { all: true });
  if (addrs.some(a => isPrivate(a.address))) throw new Error("Alamat privat tidak diizinkan");
  return u;
}

export async function safeFetch(url: string, ms = 8000, init: RequestInit = {}) {
  await assertPublicUrl(url);
  return fetch(url, { ...init, redirect: "follow", signal: AbortSignal.timeout(ms) });
}
