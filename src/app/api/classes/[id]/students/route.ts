import { NextResponse } from "next/server";
import { getTeacher } from "@/lib/auth";
import { studentCode } from "@/lib/codes";
import { getPlan } from "@/lib/plans";
import { createAdminClient } from "@/lib/supabase/admin";

/** Teacher adds a whole class list at once; each student gets an exam number (student code). */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const t = await getTeacher();
  if (!t) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const db = createAdminClient();
  const { data: cls } = await db.from("sh_classes").select("id,workspace_id").eq("id", (await ctx.params).id).maybeSingle();
  if (!cls || cls.workspace_id !== t.workspace.id) return NextResponse.json({ error: "Class not found." }, { status: 404 });
  const b = await req.json().catch(() => ({}));
  const names = [...new Set((Array.isArray(b.names) ? b.names : String(b.names || "").split("\n"))
    .map((n: string) => String(n).replace(/^\s*\d+[.)]\s*/, "").replace(/\s+/g, " ").trim().slice(0, 60)).filter((n: string) => n.length >= 2))] as string[];
  if (!names.length) return NextResponse.json({ error: "Type at least one name, one per line." }, { status: 400 });
  const plan = await getPlan(cls.workspace_id);
  const { count } = await db.from("sh_enrollments").select("student_id", { count: "exact", head: true }).eq("class_id", cls.id);
  if ((count || 0) + names.length > plan.limits.students_per_class) return NextResponse.json({ error: `A class can have up to ${plan.limits.students_per_class} students.` }, { status: 400 });

  const created: { name: string; code: string }[] = [];
  for (const name of names) {
    let row: { id: string; student_code: string } | null = null;
    for (let i = 0; i < 5 && !row; i++) {
      const { data } = await db.from("sh_students").insert({ display_name: name, student_code: studentCode() }).select("id,student_code").single();
      row = data;
    }
    if (!row) continue;
    await db.from("sh_enrollments").insert({ class_id: cls.id, student_id: row.id });
    created.push({ name, code: row.student_code });
  }
  await db.from("sh_events").insert({ type: "students_added", meta: { class_id: cls.id, count: created.length } });
  return NextResponse.json({ created });
}
