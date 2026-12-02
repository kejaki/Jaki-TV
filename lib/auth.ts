import { SignJWT, jwtVerify } from "jose";

const key = () => new TextEncoder().encode(process.env.SESSION_SECRET!);
export const COOKIE = "admin_session";

// Perbandingan waktu-konstan tanpa modul Node (aman untuk Edge runtime)
function safeEqual(a: string, b: string) {
  const ea = new TextEncoder().encode(a);
  const eb = new TextEncoder().encode(b);
  let diff = ea.length ^ eb.length;
  for (let i = 0; i < Math.max(ea.length, eb.length); i++) diff |= (ea[i] ?? 0) ^ (eb[i] ?? 0);
  return diff === 0;
}

export function checkPassword(input: string) {
  const pw = process.env.ADMIN_PASSWORD ?? "";
  return pw.length > 0 && safeEqual(input, pw);
}

export const signSession = () =>
  new SignJWT({ role: "admin" }).setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("7d").sign(key());

export async function verifySession(token?: string) {
  if (!token) return false;
  try { await jwtVerify(token, key()); return true; } catch { return false; }
}