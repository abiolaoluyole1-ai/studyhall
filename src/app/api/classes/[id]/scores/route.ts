import { NextResponse } from "next/server";
import { getTeacher } from "@/lib/auth";
import { classStudents, loadTerm, teacherClass } from "@/lib/grades";
import { createAdminClient } from "@/lib/supabase/admin";

/** Save typed scores for one subject (blank clears a score). */
export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const t = await getTeacher();
  if (!t) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const cls = await teacherClass((await ctx.params).id, t.workspace.id);
  if (!cls) return NextResponse.json({ error: "Class not found." }, { status: 404 });
  const b = await req.json().catch(() => ({}));
  const term = await loadTerm(b.termId, t.workspace.id);
  const subject = String(b.subject || "").trim().slice(0, 40);
  if (!subject) return NextResponse.json({ error: "Choose a subject." }, { status: 400 });
  const comps = new Map(term.components.map((c) => [c.key, c]));
  const students = new Set((await classStudents(cls.id)).map((s) => s.id));
  const rows = (Array.isArray(b.rows) ? b.rows : []).slice(0, 5000);
  const upserts: object[] = [], clears: { student_id: string; component: string }[] = [];
  for (const r of rows) {
    const c = comps.get(String(r.component));
    if (!c || !students.has(String(r.studentId))) continue;
    if (r.score === null || r.score === "" || r.score === undefined) { clears.push({ student_id: r.studentId, component: c.key }); continue; }
    const v = Number(r.score);
    if (!Number.isFinite(v) || v < 0 || v > c.max) return NextResponse.json({ error: `${c.name} scores must be between 0 and ${c.max}.` }, { status: 400 });
    upserts.push({ term_id: term.id, class_id: cls.id, student_id: r.studentId, subject, component: c.key, score: Math.round(v * 10) / 10, source: "manual", quiz_id: null, updated_at: new Date().toISOString() });
  }
  const db = createAdminClient();
  if (upserts.length) {
    const { error } = await db.from("sh_scores").upsert(upserts, { onConflict: "term_id,class_id,student_id,subject,component" });
    if (error) return NextResponse.json({ error: "Couldn't save the scores." }, { status: 500 });
  }
  for (const c of clears) await db.from("sh_scores").delete().eq("term_id", term.id).eq("class_id", cls.id).eq("student_id", c.student_id).eq("subject", subject).eq("component", c.component);
  return NextResponse.json({ ok: true, saved: upserts.length, cleared: clears.length });
}
