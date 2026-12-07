import { after, NextResponse } from "next/server";
import { getTeacher } from "@/lib/auth";
import { assertWithinLimit, LimitError, recordUsage } from "@/lib/plans";
import { fillQuiz } from "@/lib/quizzes/fill";
import { draftQuestions } from "@/lib/quizzes/generate";
import { loadTeacherQuiz } from "@/lib/quizzes/load";
import { publishProblem, QType, QuizQuestion, sanitizeQuestion, sanitizeSettings } from "@/lib/quizzes/types";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 180;

type Ctx = { params: Promise<{ id: string }> };

async function setup(ctx: Ctx) {
  const t = await getTeacher();
  if (!t) return { error: NextResponse.json({ error: "Sign in first." }, { status: 401 }) };
  const quiz = await loadTeacherQuiz((await ctx.params).id, t.workspace.id);
  if (!quiz) return { error: NextResponse.json({ error: "Quiz not found." }, { status: 404 }) };
  return { t, quiz };
}

export async function GET(_req: Request, ctx: Ctx) {
  const s = await setup(ctx);
  if (s.error) return s.error;
  return NextResponse.json(s.quiz);
}

export async function PATCH(req: Request, ctx: Ctx) {
  const s = await setup(ctx);
  if (s.error) return s.error;
  const { t, quiz } = s;
  if (t.isBlocked) return NextResponse.json({ error: "This account is blocked." }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const db = createAdminClient();

  // the first draft failed (e.g. Google was busy): try again in the background
  if (b.action === "retry") {
    if (quiz.gen_status !== "failed") return NextResponse.json({ error: "Nothing to retry." }, { status: 400 });
    await db.from("sh_quizzes").update({ gen_status: "generating", gen_error: null }).eq("id", quiz.id);
    after(() => fillQuiz(quiz.id));
    return NextResponse.json({ ok: true });
  }
  if (quiz.gen_status === "generating") return NextResponse.json({ error: "The AI is still drafting this quiz. Wait a moment." }, { status: 409 });

  // AI: draft extra questions (returned to the editor, saved when the teacher saves)
  if (b.action === "more") {
    if (!quiz.lesson_id) return NextResponse.json({ error: "This quiz has no lesson to draw from." }, { status: 400 });
    if (quiz.attemptCount > 0) return NextResponse.json({ error: "Questions are locked once students have answered." }, { status: 409 });
    const types = (Array.isArray(b.types) && b.types.length ? b.types : ["mcq", "tf", "short"]).filter((x: string) => ["mcq", "tf", "short"].includes(x)) as QType[];
    try {
      await assertWithinLimit(t.workspace.id, "ai_calls_per_day");
      const { data: lesson } = await db.from("sh_lessons").select("title,concept_map").eq("id", quiz.lesson_id).single();
      const concepts = ((lesson?.concept_map as { nodes?: { label: string }[] })?.nodes || []).map((n) => n.label);
      const avoid: string[] = (Array.isArray(b.existing) ? b.existing : quiz.questions.map((q) => q.prompt)).map(String);
      const draft = await draftQuestions({ lessonId: quiz.lesson_id, title: lesson?.title || quiz.title, concepts, count: 5, types, difficulty: "mixed", workspaceId: t.workspace.id, avoid, budgetMs: 160000 });
      return NextResponse.json({ questions: draft.questions });
    } catch (e) {
      return NextResponse.json({ error: (e as Error).message }, { status: e instanceof LimitError ? 400 : 502 });
    }
  }

  if (b.action === "publish" || b.action === "close" || b.action === "reopen") {
    if (b.action === "publish" || b.action === "reopen") {
      const problem = publishProblem(quiz);
      if (problem) return NextResponse.json({ error: problem }, { status: 400 });
    }
    const status = b.action === "close" ? "closed" : "published";
    await db.from("sh_quizzes").update({ status, ...(b.action === "publish" && !quiz.published_at ? { published_at: new Date().toISOString() } : {}) }).eq("id", quiz.id);
    await recordUsage(t.workspace.id, `quiz_${b.action}`, 1, { quiz: quiz.id });
    return NextResponse.json({ ok: true, status });
  }

  // Save edits
  const title = String(b.title ?? quiz.title).replace(/\s+/g, " ").trim().slice(0, 120);
  if (title.length < 2) return NextResponse.json({ error: "Give the quiz a title." }, { status: 400 });
  let classId: string | null = quiz.class_id;
  if (b.class_id !== undefined) {
    if (!b.class_id) classId = null;
    else {
      const { data: cls } = await db.from("sh_classes").select("id,workspace_id").eq("id", String(b.class_id)).maybeSingle();
      if (!cls || cls.workspace_id !== t.workspace.id) return NextResponse.json({ error: "Class not found." }, { status: 404 });
      classId = cls.id;
    }
  }
  if (!classId && quiz.status !== "draft") return NextResponse.json({ error: "A published quiz must stay assigned to a class." }, { status: 400 });
  let dueAt: string | null = quiz.due_at;
  if (b.due_at !== undefined) {
    const d = b.due_at ? new Date(b.due_at) : null;
    if (d && isNaN(d.getTime())) return NextResponse.json({ error: "That due date isn't valid." }, { status: 400 });
    dueAt = d ? d.toISOString() : null;
  }

  let questions: QuizQuestion[] = quiz.questions;
  const locked = quiz.attemptCount > 0;
  if (Array.isArray(b.questions) && !locked) {
    if (b.questions.length > 60) return NextResponse.json({ error: "A quiz can have up to 60 questions." }, { status: 400 });
    const cleaned = b.questions.map((q: QuizQuestion) => sanitizeQuestion(q, crypto.randomUUID()));
    const bad = cleaned.findIndex((q: QuizQuestion | null) => !q);
    if (bad >= 0) return NextResponse.json({ error: `Question ${bad + 1} is incomplete: check the question, the options and the correct answer.` }, { status: 400 });
    questions = cleaned as QuizQuestion[];
    if (new Set(questions.map((q) => q.id)).size !== questions.length) questions = questions.map((q) => ({ ...q, id: crypto.randomUUID() }));
    if (!questions.length && quiz.status !== "draft") return NextResponse.json({ error: "A published quiz needs at least one question." }, { status: 400 });
  }

  const subject = b.subject !== undefined ? (String(b.subject || "").replace(/\s+/g, " ").trim().slice(0, 60) || null) : quiz.subject;
  const { error } = await db.from("sh_quizzes").update({ title, subject, class_id: classId, due_at: dueAt, settings: sanitizeSettings(b.settings ?? quiz.settings) }).eq("id", quiz.id);
  if (error) return NextResponse.json({ error: "Couldn't save the quiz." }, { status: 500 });

  if (Array.isArray(b.questions) && !locked) {
    const keep = questions.map((q) => q.id);
    const { data: existing } = await db.from("sh_questions").select("id").eq("quiz_id", quiz.id);
    const gone = (existing || []).map((r) => r.id).filter((x) => !keep.includes(x));
    if (gone.length) await db.from("sh_questions").delete().in("id", gone);
    if (questions.length) {
      const { error: qe } = await db.from("sh_questions").upsert(questions.map((q, i) => ({
        id: q.id, quiz_id: quiz.id, position: i, type: q.type, prompt: q.prompt, options: q.options, answer: q.answer,
        explanation: q.explanation || null, source_page: q.source_page, concept: q.concept || null,
      })));
      if (qe) return NextResponse.json({ error: "Couldn't save the questions." }, { status: 500 });
    }
  }
  return NextResponse.json({ ok: true, locked });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const s = await setup(ctx);
  if (s.error) return s.error;
  if (s.t.isDemo) return NextResponse.json({ error: "The demo account can't delete quizzes." }, { status: 403 });
  await createAdminClient().from("sh_quizzes").delete().eq("id", s.quiz.id);
  return NextResponse.json({ ok: true });
}
