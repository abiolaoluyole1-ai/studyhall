import { after, NextResponse } from "next/server";
import { getTeacher } from "@/lib/auth";
import { assertWithinLimit, LimitError } from "@/lib/plans";
import { fillQuiz } from "@/lib/quizzes/fill";
import { Difficulty } from "@/lib/quizzes/generate";
import { DEFAULT_SETTINGS, QType } from "@/lib/quizzes/types";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 300;

/** Creates a draft quiz from a lesson, with AI-drafted questions for the teacher to review. */
export async function POST(req: Request) {
  const t = await getTeacher();
  if (!t) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (t.isBlocked) return NextResponse.json({ error: "This account is blocked." }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const db = createAdminClient();

  const { data: lesson } = await db.from("sh_lessons").select("id,workspace_id,class_id,title,status,concept_map").eq("id", String(b.lessonId || "")).maybeSingle();
  if (!lesson || lesson.workspace_id !== t.workspace.id) return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
  if (lesson.status !== "ready") return NextResponse.json({ error: "This lesson isn't ready yet." }, { status: 400 });

  const count = [5, 10, 15, 20].includes(Number(b.count)) ? Number(b.count) : 10;
  const types = (Array.isArray(b.types) ? b.types : []).filter((x: string) => ["mcq", "tf", "short"].includes(x)) as QType[];
  if (!types.length) return NextResponse.json({ error: "Pick at least one question type." }, { status: 400 });
  const difficulty: Difficulty = ["easy", "mixed", "hard"].includes(b.difficulty) ? b.difficulty : "mixed";

  try {
    await assertWithinLimit(t.workspace.id, "ai_calls_per_day");
  } catch (e) {
    if (e instanceof LimitError) return NextResponse.json({ error: e.message }, { status: 400 });
    throw e;
  }

  const { data: quiz, error } = await db.from("sh_quizzes").insert({
    workspace_id: t.workspace.id, class_id: lesson.class_id, lesson_id: lesson.id, title: `${lesson.title} quiz`.slice(0, 120),
    settings: { ...DEFAULT_SETTINGS, time_limit_min: Math.max(5, Math.min(60, Math.round(count * 1.5))) }, created_by: t.id,
    gen_status: "generating", gen_options: { count, types, difficulty },
  }).select("id").single();
  if (error || !quiz) return NextResponse.json({ error: "Couldn't create the quiz." }, { status: 500 });
  // drafting can take a while when Google is busy, so it runs after the response
  after(() => fillQuiz(quiz.id));
  return NextResponse.json({ id: quiz.id });
}
