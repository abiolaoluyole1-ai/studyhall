import { NextResponse } from "next/server";
import { askNotes, AskTurn } from "@/lib/ask";
import { getTeacher } from "@/lib/auth";
import { assertWithinLimit, LimitError } from "@/lib/plans";
import { getStudent } from "@/lib/student";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 60;
const STUDENT_DAILY_LIMIT = 30;

/** Ask the lesson: answers come only from the teacher's notes for that class or lesson. */
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const question = String(b.question || "").replace(/\s+/g, " ").trim().slice(0, 400);
  if (question.length < 3) return NextResponse.json({ error: "Type a question first." }, { status: 400 });
  const db = createAdminClient();

  // scope: one lesson, or every ready lesson in a class
  let classId = String(b.classId || "");
  let lessonIds: string[] = [];
  if (b.lessonId) {
    const { data: l } = await db.from("sh_lessons").select("id,class_id,workspace_id,status").eq("id", String(b.lessonId)).maybeSingle();
    if (!l || l.status !== "ready") return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
    lessonIds = [l.id];
    classId = l.class_id || "";
    if (!classId) {
      // a lesson not yet put in a class: only its teacher can ask it
      const t = await getTeacher();
      if (!t || t.workspace.id !== l.workspace_id) return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
      return run(t.workspace.id, lessonIds, question, b.history, null);
    }
  }
  const { data: cls } = await db.from("sh_classes").select("id,workspace_id,allow_ask,archived").eq("id", classId).maybeSingle();
  if (!cls) return NextResponse.json({ error: "Class not found." }, { status: 404 });
  if (!lessonIds.length) {
    const { data: ls } = await db.from("sh_lessons").select("id").eq("class_id", cls.id).eq("status", "ready").limit(50);
    lessonIds = (ls || []).map((x) => x.id);
    if (!lessonIds.length) return NextResponse.json({ error: "Your teacher hasn't added any lessons to this class yet." }, { status: 400 });
  }

  const [student, teacher] = await Promise.all([getStudent(), getTeacher()]);
  if (teacher && teacher.workspace.id === cls.workspace_id) return run(cls.workspace_id, lessonIds, question, b.history, null);
  if (!student) return NextResponse.json({ error: "Join your class first." }, { status: 401 });
  const { data: enr } = await db.from("sh_enrollments").select("student_id").eq("class_id", cls.id).eq("student_id", student.id).maybeSingle();
  if (!enr) return NextResponse.json({ error: "Class not found." }, { status: 404 });
  if (!cls.allow_ask || cls.archived) return NextResponse.json({ error: "Your teacher has turned off Ask the lesson for this class right now." }, { status: 403 });

  const since = new Date(); since.setUTCHours(0, 0, 0, 0);
  const { count } = await db.from("sh_events").select("id", { count: "exact", head: true }).eq("type", "ask").eq("meta->>student", student.id).gte("created_at", since.toISOString());
  if ((count || 0) >= STUDENT_DAILY_LIMIT) return NextResponse.json({ error: `You've asked ${STUDENT_DAILY_LIMIT} questions today. Come back tomorrow, or go over your flashcards.` }, { status: 429 });
  return run(cls.workspace_id, lessonIds, question, b.history, student.id);
}

async function run(workspaceId: string, lessonIds: string[], question: string, rawHistory: unknown, studentId: string | null) {
  try {
    await assertWithinLimit(workspaceId, "ai_calls_per_day");
  } catch (e) {
    if (e instanceof LimitError) return NextResponse.json({ error: "Ask the lesson is resting for today. Try again tomorrow." }, { status: 429 });
    throw e;
  }
  const history: AskTurn[] = (Array.isArray(rawHistory) ? rawHistory : [])
    .filter((t) => t && (t.role === "student" || t.role === "notes") && typeof t.text === "string").slice(-6)
    .map((t) => ({ role: t.role, text: String(t.text).slice(0, 600) }));
  try {
    const out = await askNotes({ lessonIds, question, history, workspaceId });
    await createAdminClient().from("sh_events").insert({ type: "ask", meta: { student: studentId, covered: out.covered, lessons: lessonIds.length } });
    return NextResponse.json(out);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message || "Something went wrong. Try again." }, { status: 502 });
  }
}
