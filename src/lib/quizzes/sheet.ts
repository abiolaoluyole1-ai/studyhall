import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export interface SheetExam { id: string; label: string; title: string; subject: string | null; max: number }
export interface SheetRow { id: string; name: string; code: string; scores: (number | null)[]; raw: (string | null)[]; avg: number | null; taken: number; position: number | null }

/** Class result sheet: every student × every exam, average and position (ties share a position). */
export async function classSheet(classId: string, workspaceId: string) {
  const db = createAdminClient();
  const { data: cls } = await db.from("sh_classes").select("id,name,subject,workspace_id,sh_workspaces(name)").eq("id", classId).maybeSingle();
  if (!cls || cls.workspace_id !== workspaceId) return null;
  const [{ data: qz }, { data: enr }] = await Promise.all([
    db.from("sh_quizzes").select("id,title,subject,status,published_at").eq("class_id", classId).in("status", ["published", "closed"]).order("subject", { ascending: true, nullsFirst: false }).order("published_at"),
    db.from("sh_enrollments").select("sh_students(id,display_name,student_code)").eq("class_id", classId),
  ]);
  const quizIds = (qz || []).map((q) => q.id);
  const { data: atts } = quizIds.length ? await db.from("sh_attempts").select("quiz_id,student_id,score,max_score,best_score,submitted_at").in("quiz_id", quizIds).not("submitted_at", "is", null) : { data: [] };
  const exams: SheetExam[] = (qz || []).map((q) => ({ id: q.id, title: q.title, subject: q.subject, label: q.subject ? `${q.subject}` : q.title, max: 0 }));
  // two exams in the same subject: add the title so the columns stay clear
  const dup = new Map<string, number>();
  exams.forEach((e) => dup.set(e.label, (dup.get(e.label) || 0) + 1));
  exams.forEach((e) => { if ((dup.get(e.label) || 0) > 1) e.label = `${e.label}: ${e.title}`; });
  const byKey = new Map((atts || []).map((a) => [`${a.quiz_id}:${a.student_id}`, a]));
  for (const a of atts || []) { const e = exams.find((x) => x.id === a.quiz_id); if (e && a.max_score) e.max = Math.max(e.max, a.max_score); }

  type S = { id: string; display_name: string; student_code: string };
  const students = ((enr || []) as unknown as { sh_students: S | null }[]).map((e) => e.sh_students).filter((s): s is S => !!s).sort((a, b) => a.display_name.localeCompare(b.display_name));
  const rows: SheetRow[] = students.map((s) => {
    const scores = exams.map((e) => {
      const a = byKey.get(`${e.id}:${s.id}`);
      if (!a?.max_score) return null;
      const best = Math.max(a.score ?? 0, a.best_score ?? 0);
      return Math.round((best / a.max_score) * 100);
    });
    const raw = exams.map((e) => { const a = byKey.get(`${e.id}:${s.id}`); return a?.max_score ? `${Math.max(a.score ?? 0, a.best_score ?? 0)}/${a.max_score}` : null; });
    const got = scores.filter((x): x is number => x !== null);
    return { id: s.id, name: s.display_name, code: s.student_code, scores, raw, taken: got.length, avg: got.length ? Math.round((got.reduce((a, b) => a + b, 0) / got.length) * 10) / 10 : null, position: null };
  });
  const ranked = rows.filter((r) => r.avg !== null).sort((a, b) => b.avg! - a.avg!);
  ranked.forEach((r, i) => { r.position = i > 0 && ranked[i - 1].avg === r.avg ? ranked[i - 1].position : i + 1; });
  const examAvg = exams.map((_, i) => { const v = rows.map((r) => r.scores[i]).filter((x): x is number => x !== null); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; });
  return { cls: { id: cls.id, name: cls.name, school: (cls.sh_workspaces as unknown as { name: string } | null)?.name || "" }, exams, rows, examAvg };
}

export const ordinal = (n: number) => { const s = ["th", "st", "nd", "rd"], v = n % 100; return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`; };
