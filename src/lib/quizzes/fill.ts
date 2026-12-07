import "server-only";
import { recordUsage } from "@/lib/plans";
import { createAdminClient } from "@/lib/supabase/admin";
import { Difficulty, draftQuestions } from "./generate";
import { QType } from "./types";

export interface GenOptions { count: number; types: QType[]; difficulty: Difficulty }

/** Runs in the background after the quiz row exists: drafts the questions and saves them. */
export async function fillQuiz(quizId: string) {
  const db = createAdminClient();
  const { data: quiz } = await db.from("sh_quizzes").select("id,workspace_id,lesson_id,title,gen_options").eq("id", quizId).maybeSingle();
  if (!quiz?.lesson_id) return;
  const o = quiz.gen_options as GenOptions;
  try {
    const { data: lesson } = await db.from("sh_lessons").select("title,concept_map").eq("id", quiz.lesson_id).single();
    const concepts = ((lesson?.concept_map as { nodes?: { label: string }[] })?.nodes || []).map((n) => n.label);
    const draft = await draftQuestions({ lessonId: quiz.lesson_id, title: lesson?.title || quiz.title, concepts, count: o.count, types: o.types, difficulty: o.difficulty, workspaceId: quiz.workspace_id, budgetMs: 230000 });
    await db.from("sh_questions").delete().eq("quiz_id", quizId);
    const { error } = await db.from("sh_questions").insert(draft.questions.map((q, i) => ({
      id: q.id, quiz_id: quizId, position: i, type: q.type, prompt: q.prompt, options: q.options, answer: q.answer,
      explanation: q.explanation, source_page: q.source_page, concept: q.concept,
    })));
    if (error) throw new Error("Couldn't save the questions.");
    await db.from("sh_quizzes").update({ title: draft.title, gen_status: null, gen_error: null }).eq("id", quizId);
    await recordUsage(quiz.workspace_id, "quiz_created", 1, { quiz: quizId, count: draft.questions.length });
  } catch (e) {
    await db.from("sh_quizzes").update({ gen_status: "failed", gen_error: (e as Error).message.slice(0, 300) }).eq("id", quizId);
  }
}
