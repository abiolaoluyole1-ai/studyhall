import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { canManageSchool, getTeacher } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

/** Create (or reuse) an invite link for teachers or admins to join this school. */
export async function POST(req: Request) {
  const t = await getTeacher();
  if (!t) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!canManageSchool(t)) return NextResponse.json({ error: "Only the principal or school admin can invite staff." }, { status: 403 });
  if (t.isDemo) return NextResponse.json({ error: "The demo school can't invite staff." }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const role = b.role === "admin" ? "admin" : "teacher";
  const db = createAdminClient();
  if (b.revoke) {
    await db.from("sh_invites").update({ revoked: true }).eq("workspace_id", t.workspace.id).eq("role", role);
    return NextResponse.json({ ok: true });
  }
  const { data: existing } = await db.from("sh_invites").select("token").eq("workspace_id", t.workspace.id).eq("role", role).eq("revoked", false).gt("expires_at", new Date().toISOString()).limit(1).maybeSingle();
  const token = existing?.token || randomBytes(18).toString("base64url");
  if (!existing) await db.from("sh_invites").insert({ token, workspace_id: t.workspace.id, role, created_by: t.id });
  const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;
  return NextResponse.json({ url: `${origin}/school/join/${token}` });
}
