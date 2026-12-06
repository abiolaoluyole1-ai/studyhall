import { NextResponse } from "next/server";
import { getTeacher } from "@/lib/auth";
import { assertWithinLimit, LimitError, recordUsage } from "@/lib/plans";
import { Difficulty, draftQuestions } from "@/lib/quizzes/generate";
import { DEFAULT_SETTINGS, QType } from "@/lib/quizzes/types";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 60;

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

  const concepts = ((lesson.concept_map as { nodes?: { label: string }[] })?.nodes || []).map((n) => n.label);
  let draft;
  try {
    draft = await draftQuestions({ lessonId: lesson.id, title: lesson.title, concepts, count, types, difficulty, workspaceId: t.workspace.id });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }

  const { data: quiz, error } = await db.from("sh_quizzes").insert({
    workspace_id: t.workspace.id, class_id: lesson.class_id, lesson_id: lesson.id, title: draft.title,
    settings: { ...DEFAULT_SETTINGS, time_limit_min: Math.max(5, Math.min(60, Math.round(count * 1.5))) }, created_by: t.id,
  }).select("id").single();
  if (error || !quiz) return NextResponse.json({ error: "Couldn't save the quiz." }, { status: 500 });

  await db.from("sh_questions").insert(draft.questions.map((q, i) => ({
    id: q.id, quiz_id: quiz.id, position: i, type: q.type, prompt: q.prompt, options: q.options, answer: q.answer,
    explanation: q.explanation, source_page: q.source_page, concept: q.concept,
  })));
  await recordUsage(t.workspace.id, "quiz_created", 1, { quiz: quiz.id, count: draft.questions.length });
  return NextResponse.json({ id: quiz.id });
}
