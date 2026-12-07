import { NextResponse } from "next/server";
import { getTeacher } from "@/lib/auth";
import { teacherClass } from "@/lib/grades";
import { createAdminClient } from "@/lib/supabase/admin";

/** Add or remove a subject the class offers. */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const t = await getTeacher();
  if (!t) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const cls = await teacherClass((await ctx.params).id, t.workspace.id);
  if (!cls) return NextResponse.json({ error: "Class not found." }, { status: 404 });
  const b = await req.json().catch(() => ({}));
  const names = String(b.subject || "").split(/[\n,]/).map((s) => s.replace(/\s+/g, " ").trim().slice(0, 40)).filter((s) => s.length >= 2);
  let subjects = [...(cls.subjects || [])];
  if (b.remove) subjects = subjects.filter((s) => s.toLowerCase() !== String(b.remove).toLowerCase());
  for (const n of names) if (!subjects.some((s) => s.toLowerCase() === n.toLowerCase())) subjects.push(n);
  if (subjects.length > 25) return NextResponse.json({ error: "Up to 25 subjects per class." }, { status: 400 });
  await createAdminClient().from("sh_classes").update({ subjects }).eq("id", cls.id);
  return NextResponse.json({ ok: true, subjects });
}
