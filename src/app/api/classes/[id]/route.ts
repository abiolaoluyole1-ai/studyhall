import { NextResponse } from "next/server";
import { getTeacher } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

/** Teacher class settings (for now: Ask the lesson on/off). */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const t = await getTeacher();
  if (!t) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const db = createAdminClient();
  const { data: cls } = await db.from("sh_classes").select("id,workspace_id").eq("id", (await ctx.params).id).maybeSingle();
  if (!cls || cls.workspace_id !== t.workspace.id) return NextResponse.json({ error: "Class not found." }, { status: 404 });
  const b = await req.json().catch(() => ({}));
  if (typeof b.allow_ask !== "boolean") return NextResponse.json({ error: "Nothing to change." }, { status: 400 });
  await db.from("sh_classes").update({ allow_ask: b.allow_ask }).eq("id", cls.id);
  return NextResponse.json({ ok: true, allow_ask: b.allow_ask });
}
