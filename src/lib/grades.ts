import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export interface Component { key: string; name: string; max: number }
export interface GradeBand { min: number; grade: string; remark: string }
export interface Term { id: string; workspace_id: string; name: string; components: Component[]; grading: GradeBand[]; is_current: boolean; resumes_on: string | null }

export const DEFAULT_COMPONENTS: Component[] = [{ key: "ca1", name: "1st CA", max: 20 }, { key: "ca2", name: "2nd CA", max: 20 }, { key: "exam", name: "Exam", max: 60 }];
export const DEFAULT_GRADING: GradeBand[] = [
  { min: 70, grade: "A", remark: "Excellent" }, { min: 60, grade: "B", remark: "Very good" }, { min: 50, grade: "C", remark: "Good" },
  { min: 45, grade: "D", remark: "Fair" }, { min: 40, grade: "E", remark: "Pass" }, { min: 0, grade: "F", remark: "Fail" },
];

/** Nigerian session: Sept–Dec first term, Jan–Apr second, May–Aug third. */
export function defaultTermName(d = new Date()) {
  const m = d.getMonth(), y = d.getFullYear();
  const start = m >= 8 ? y : y - 1;
  const term = m >= 8 ? "First" : m <= 3 ? "Second" : "Third";
  return `${term} Term ${start}/${start + 1}`;
}

export function gradeFor(total: number, grading: GradeBand[]) {
  const bands = [...grading].sort((a, b) => b.min - a.min);
  return bands.find((b) => total >= b.min) || bands[bands.length - 1] || { grade: "-", remark: "", min: 0 };
}

export const ordinal = (n: number) => { const s = ["th", "st", "nd", "rd"], v = n % 100; return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`; };

/** Positions with ties sharing a place (1, 2, 2, 4). */
export function rank<T>(items: T[], value: (t: T) => number | null): Map<T, number> {
  const scored = items.filter((t) => value(t) !== null).sort((a, b) => value(b)! - value(a)!);
  const out = new Map<T, number>();
  scored.forEach((t, i) => out.set(t, i > 0 && value(scored[i - 1]) === value(t) ? out.get(scored[i - 1])! : i + 1));
  return out;
}

export function cleanComponents(raw: unknown): Component[] | null {
  if (!Array.isArray(raw) || !raw.length || raw.length > 8) return null;
  const seen = new Set<string>();
  const out: Component[] = [];
  for (const r of raw as Partial<Component>[]) {
    const name = String(r?.name || "").replace(/\s+/g, " ").trim().slice(0, 24);
    const max = Number(r?.max);
    if (!name || !Number.isFinite(max) || max <= 0 || max > 100) return null;
    let key = String(r?.key || name).toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 16) || `c${out.length + 1}`;
    while (seen.has(key)) key += "x";
    seen.add(key);
    out.push({ key, name, max: Math.round(max * 10) / 10 });
  }
  return out;
}

export function cleanGrading(raw: unknown): GradeBand[] | null {
  if (!Array.isArray(raw) || !raw.length || raw.length > 12) return null;
  const out = (raw as Partial<GradeBand>[]).map((g) => ({ min: Number(g?.min), grade: String(g?.grade || "").trim().slice(0, 4), remark: String(g?.remark || "").trim().slice(0, 24) }));
  if (out.some((g) => !g.grade || !Number.isFinite(g.min) || g.min < 0 || g.min > 100)) return null;
  if (!out.some((g) => g.min === 0)) out.push({ min: 0, grade: "F", remark: "Fail" });
  return out.sort((a, b) => b.min - a.min);
}

/** The school's current term; created with sensible defaults the first time. */
export async function currentTerm(workspaceId: string): Promise<Term> {
  const db = createAdminClient();
  const { data } = await db.from("sh_terms").select("*").eq("workspace_id", workspaceId).eq("is_current", true).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (data) return data as Term;
  const { data: made } = await db.from("sh_terms").insert({ workspace_id: workspaceId, name: defaultTermName(), components: DEFAULT_COMPONENTS, grading: DEFAULT_GRADING }).select("*").single();
  return made as Term;
}

export async function loadTerm(termId: string | undefined, workspaceId: string): Promise<Term> {
  if (termId && /^[0-9a-f-]{36}$/i.test(termId)) {
    const { data } = await createAdminClient().from("sh_terms").select("*").eq("id", termId).maybeSingle();
    if (data && data.workspace_id === workspaceId) return data as Term;
  }
  return currentTerm(workspaceId);
}

export async function teacherClass(classId: string, workspaceId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(classId)) return null;
  const { data } = await createAdminClient().from("sh_classes").select("id,name,subject,subjects,workspace_id").eq("id", classId).maybeSingle();
  return data && data.workspace_id === workspaceId ? data : null;
}

/** Subjects for a class: the ones added by hand plus any exam subjects. */
export async function classSubjects(cls: { id: string; subject: string | null; subjects: string[] | null }) {
  const { data } = await createAdminClient().from("sh_quizzes").select("subject").eq("class_id", cls.id).not("subject", "is", null);
  const all = [...(cls.subjects || []), ...(data || []).map((q) => q.subject as string)];
  if (!all.length && cls.subject) all.push(cls.subject);
  const seen = new Map<string, string>();
  for (const s of all) { const k = s.trim().toLowerCase(); if (k && !seen.has(k)) seen.set(k, s.trim()); }
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}

export async function classStudents(classId: string) {
  const { data } = await createAdminClient().from("sh_enrollments").select("sh_students(id,display_name,student_code)").eq("class_id", classId);
  type S = { id: string; display_name: string; student_code: string };
  return ((data || []) as unknown as { sh_students: S | null }[]).map((e) => e.sh_students).filter((s): s is S => !!s).sort((a, b) => a.display_name.localeCompare(b.display_name));
}

export interface SubjectResult { subject: string; parts: Record<string, number | null>; total: number | null; grade: string; remark: string; position: number | null; classAvg: number | null; highest: number | null; lowest: number | null }
export interface StudentReport {
  student: { id: string; name: string; code: string };
  subjects: SubjectResult[];
  grandTotal: number; average: number | null; position: number | null; counted: number;
  teacherComment: string; principalComment: string;
}

/** Everything a report card needs, for every student in the class. */
export async function classReport(classId: string, workspaceId: string, termId?: string) {
  const cls = await teacherClass(classId, workspaceId);
  if (!cls) return null;
  const term = await loadTerm(termId, workspaceId);
  const db = createAdminClient();
  const [subjects, students, { data: scores }, { data: comments }, { data: ws }] = await Promise.all([
    classSubjects(cls), classStudents(classId),
    db.from("sh_scores").select("student_id,subject,component,score").eq("class_id", classId).eq("term_id", term.id),
    db.from("sh_report_comments").select("student_id,teacher_comment,principal_comment").eq("class_id", classId).eq("term_id", term.id),
    db.from("sh_workspaces").select("name,address,motto,logo_path,brand_color").eq("id", workspaceId).single(),
  ]);
  const key = (s: string, sub: string, c: string) => `${s}|${sub.toLowerCase()}|${c}`;
  const map = new Map((scores || []).map((r) => [key(r.student_id, r.subject, r.component), r.score === null ? null : Number(r.score)]));
  const usedSubjects = subjects.filter((sub) => students.some((st) => term.components.some((c) => map.get(key(st.id, sub, c.key)) != null)));

  const reports: StudentReport[] = students.map((st) => {
    const subs: SubjectResult[] = usedSubjects.map((sub) => {
      const parts: Record<string, number | null> = {};
      let any = false, total = 0;
      for (const c of term.components) { const v = map.get(key(st.id, sub, c.key)) ?? null; parts[c.key] = v; if (v !== null) { any = true; total += v; } }
      const t = any ? Math.round(total * 10) / 10 : null;
      const g = t === null ? { grade: "-", remark: "Absent" } : gradeFor(t, term.grading);
      return { subject: sub, parts, total: t, grade: g.grade, remark: g.remark, position: null, classAvg: null, highest: null, lowest: null };
    });
    const counted = subs.filter((s) => s.total !== null);
    const grand = Math.round(counted.reduce((a, s) => a + (s.total || 0), 0) * 10) / 10;
    const cm = (comments || []).find((c) => c.student_id === st.id);
    return {
      student: { id: st.id, name: st.display_name, code: st.student_code }, subjects: subs, grandTotal: grand,
      average: counted.length ? Math.round((grand / counted.length) * 10) / 10 : null, position: null, counted: counted.length,
      teacherComment: cm?.teacher_comment || "", principalComment: cm?.principal_comment || "",
    };
  });
  // subject positions and class stats
  usedSubjects.forEach((_, i) => {
    const pos = rank(reports, (r) => r.subjects[i].total);
    const vals = reports.map((r) => r.subjects[i].total).filter((v): v is number => v !== null);
    const avg = vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10 : null;
    reports.forEach((r) => {
      r.subjects[i].position = pos.get(r) ?? null;
      r.subjects[i].classAvg = avg;
      r.subjects[i].highest = vals.length ? Math.max(...vals) : null;
      r.subjects[i].lowest = vals.length ? Math.min(...vals) : null;
    });
  });
  const overall = rank(reports, (r) => r.average);
  reports.forEach((r) => { r.position = overall.get(r) ?? null; });
  return { cls, term, subjects: usedSubjects, allSubjects: subjects, reports, school: ws as { name: string; address: string | null; motto: string | null; logo_path: string | null; brand_color: string | null }, total: students.length };
}
