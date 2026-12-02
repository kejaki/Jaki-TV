import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";

const FIELDS = ["name", "url", "logo", "grp", "tvg_id", "sort_order", "active"] as const;

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const b = await req.json();
  const keys = FIELDS.filter(k => k in b);
  if (!keys.length) return NextResponse.json({ error: "Tidak ada field" }, { status: 400 });
  const set = keys.map((k, i) => `${k} = $${i + 1}`).join(", ");
  const rows = await sql.query(
    `UPDATE channels SET ${set} WHERE id = $${keys.length + 1} RETURNING *`,
    [...keys.map(k => b[k]), Number(id)]
  );
  return rows.length ? NextResponse.json(rows[0]) : NextResponse.json({ error: "Tidak ditemukan" }, { status: 404 });
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await sql`DELETE FROM channels WHERE id = ${Number(id)}`;
  return NextResponse.json({ ok: true });
}
