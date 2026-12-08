import { NextResponse } from "next/server";
import { canManageSchool, getTeacher } from "@/lib/auth";
import { cleanComponents, cleanGrading, currentTerm } from "@/lib/grades";
import { createAdminClient } from "@/lib/supabase/admin";

/** Update the current term (name, score split, grading), or start a new term. */
export async function POST(req: Request) {
  const t = await getTeacher();
  if (!t) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!canManageSchool(t)) return NextResponse.json({ error: "Only the principal or school admin can change term settings." }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const name = String(b.name || "").replace(/\s+/g, " ").trim().slice(0, 60);
  if (name.length < 3) return NextResponse.json({ error: "Name the term, e.g. First Term 2026/2027." }, { status: 400 });
  const components = cleanComponents(b.components);
  if (!components) return NextResponse.json({ error: "Each score part needs a name and a maximum between 1 and 100." }, { status: 400 });
  const total = components.reduce((a, c) => a + c.max, 0);
  if (Math.abs(total - 100) > 0.01) return NextResponse.json({ error: `The parts must add up to 100 (now ${total}).` }, { status: 400 });
  const grading = cleanGrading(b.grading);
  if (!grading) return NextResponse.json({ error: "Check the grading scale." }, { status: 400 });
  const resumes = b.resumes_on ? String(b.resumes_on).slice(0, 10) : null;
  const db = createAdminClient();
  if (b.newTerm) {
    await db.from("sh_terms").update({ is_current: false }).eq("workspace_id", t.workspace.id);
    const { data } = await db.from("sh_terms").insert({ workspace_id: t.workspace.id, name, components, grading, resumes_on: resumes, is_current: true }).select("id").single();
    return NextResponse.json({ ok: true, id: data?.id });
  }
  const term = await currentTerm(t.workspace.id);
  await db.from("sh_terms").update({ name, components, grading, resumes_on: resumes }).eq("id", term.id);
  return NextResponse.json({ ok: true, id: term.id });
}
