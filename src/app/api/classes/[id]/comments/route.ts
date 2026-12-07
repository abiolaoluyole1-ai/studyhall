import { NextResponse } from "next/server";
import { getTeacher } from "@/lib/auth";
import { loadTerm, teacherClass } from "@/lib/grades";
import { createAdminClient } from "@/lib/supabase/admin";

/** Teacher's and principal's comments for one student's report card. */
export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const t = await getTeacher();
  if (!t) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const cls = await teacherClass((await ctx.params).id, t.workspace.id);
  if (!cls) return NextResponse.json({ error: "Class not found." }, { status: 404 });
  const b = await req.json().catch(() => ({}));
  const term = await loadTerm(b.termId, t.workspace.id);
  const clip = (s: unknown) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, 300) || null;
  const { error } = await createAdminClient().from("sh_report_comments").upsert({
    term_id: term.id, class_id: cls.id, student_id: String(b.studentId || ""), teacher_comment: clip(b.teacher), principal_comment: clip(b.principal), updated_at: new Date().toISOString(),
  }, { onConflict: "term_id,student_id" });
  if (error) return NextResponse.json({ error: "Couldn't save." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
