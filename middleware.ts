import { NextRequest, NextResponse } from "next/server";
import { COOKIE, verifySession } from "@/lib/auth";

// Lindungi semua /api/admin/* kecuali login
export async function middleware(req: NextRequest) {
  if (req.nextUrl.pathname === "/api/admin/login") return NextResponse.next();
  if (await verifySession(req.cookies.get(COOKIE)?.value)) return NextResponse.next();
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

export const config = { matcher: "/api/admin/:path*" };
