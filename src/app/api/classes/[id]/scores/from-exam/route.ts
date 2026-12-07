import { NextResponse } from "next/server";
import { getTeacher } from "@/lib/auth";
import { classStudents, loadTerm, teacherClass } from "@/lib/grades";
import { createAdminClient } from "@/lib/supabase/admin";

/** Pull a Studyhall exam's results into a score column, scaled to that column's maximum. */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const t = await getTeacher();
  if (!t) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const cls = await teacherClass((await ctx.params).id, t.workspace.id);
  if (!cls) return NextResponse.json({ error: "Class not found." }, { status: 404 });
  const b = await req.json().catch(() => ({}));
  const term = await loadTerm(b.termId, t.workspace.id);
  const comp = term.components.find((c) => c.key === String(b.component));
  const subject = String(b.subject || "").trim().slice(0, 40);
  if (!comp || !subject) return NextResponse.json({ error: "Choose a subject and a score column." }, { status: 400 });
  const db = createAdminClient();
  const { data: quiz } = await db.from("sh_quizzes").select("id,class_id,workspace_id,title").eq("id", String(b.quizId || "")).maybeSingle();
  if (!quiz || quiz.workspace_id !== t.workspace.id || quiz.class_id !== cls.id) return NextResponse.json({ error: "Exam not found in this class." }, { status: 404 });
  const students = new Set((await classStudents(cls.id)).map((s) => s.id));
  const { data: atts } = await db.from("sh_attempts").select("student_id,score,best_score,max_score").eq("quiz_id", quiz.id).not("submitted_at", "is", null);
  const rows = (atts || []).filter((a) => students.has(a.student_id) && a.max_score).map((a) => ({
    term_id: term.id, class_id: cls.id, student_id: a.student_id, subject, component: comp.key,
    score: Math.round((Math.max(a.score ?? 0, a.best_score ?? 0) / a.max_score!) * comp.max * 10) / 10,
    source: "exam", quiz_id: quiz.id, updated_at: new Date().toISOString(),
  }));
  if (rows.length) await db.from("sh_scores").upsert(rows, { onConflict: "term_id,class_id,student_id,subject,component" });
  return NextResponse.json({ ok: true, filled: rows.length, title: quiz.title });
}
