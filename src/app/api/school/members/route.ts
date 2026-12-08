import { NextResponse } from "next/server";
import { canManageSchool, getTeacher } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

/** Change a staff member's role or remove them from the school. The owner can't be removed. */
export async function POST(req: Request) {
  const t = await getTeacher();
  if (!t) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!canManageSchool(t)) return NextResponse.json({ error: "Only the principal or school admin can manage staff." }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const db = createAdminClient();
  const { data: m } = await db.from("sh_members").select("user_id,role").eq("workspace_id", t.workspace.id).eq("user_id", String(b.userId || "")).maybeSingle();
  if (!m) return NextResponse.json({ error: "Not found." }, { status: 404 });
  if (m.role === "owner") return NextResponse.json({ error: "The school owner can't be changed." }, { status: 400 });
  if (b.remove) {
    await db.from("sh_members").delete().eq("workspace_id", t.workspace.id).eq("user_id", m.user_id);
    await db.from("sh_profiles").update({ active_workspace_id: null }).eq("id", m.user_id).eq("active_workspace_id", t.workspace.id);
  } else if (b.role === "admin" || b.role === "teacher") {
    await db.from("sh_members").update({ role: b.role }).eq("workspace_id", t.workspace.id).eq("user_id", m.user_id);
  }
  return NextResponse.json({ ok: true });
}
