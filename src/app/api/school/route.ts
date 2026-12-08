import { NextResponse } from "next/server";
import { canManageSchool, getTeacher } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

/** School details printed on report cards and result slips. */
export async function PATCH(req: Request) {
  const t = await getTeacher();
  if (!t) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!canManageSchool(t)) return NextResponse.json({ error: "Only the principal or school admin can change school details." }, { status: 403 });
  if (t.isDemo) return NextResponse.json({ error: "The demo school's details can't be changed." }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const clip = (v: unknown, n: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n) || null;
  const name = clip(b.name, 80);
  if (!name || name.length < 3) return NextResponse.json({ error: "Enter the school's name." }, { status: 400 });
  const color = /^#[0-9a-f]{6}$/i.test(String(b.brand_color || "")) ? String(b.brand_color) : null;
  await createAdminClient().from("sh_workspaces").update({ name, address: clip(b.address, 120), motto: clip(b.motto, 80), brand_color: color }).eq("id", t.workspace.id);
  return NextResponse.json({ ok: true });
}
