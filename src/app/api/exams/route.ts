import { NextResponse } from "next/server";
import { getTeacher } from "@/lib/auth";
import { extractPages } from "@/lib/lessons/extract";
import { assertWithinLimit, LimitError, recordUsage } from "@/lib/plans";
import { aiReadQuestions, parseCsv, parseQuestionRows, parseQuestionText } from "@/lib/quizzes/import";
import { DEFAULT_SETTINGS, QuizQuestion } from "@/lib/quizzes/types";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 300;
const MAX_BYTES = 8 * 1024 * 1024;

/** Creates an exam from the school's own questions (file, pasted text, or empty to type in). */
export async function POST(req: Request) {
  const t = await getTeacher();
  if (!t) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (t.isBlocked) return NextResponse.json({ error: "This account is blocked." }, { status: 403 });
  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Something was missing. Try again." }, { status: 400 });
  const title = String(form.get("title") || "").replace(/\s+/g, " ").trim().slice(0, 120);
  const subject = String(form.get("subject") || "").replace(/\s+/g, " ").trim().slice(0, 60) || null;
  const classId = String(form.get("classId") || "") || null;
  const mode = String(form.get("mode") || "blank");
  const allowAI = form.get("ai") === "1";
  if (title.length < 2) return NextResponse.json({ error: "Give the exam a title, e.g. \"First Term Exam\"." }, { status: 400 });
  const db = createAdminClient();
  if (classId) {
    const { data: cls } = await db.from("sh_classes").select("workspace_id").eq("id", classId).maybeSingle();
    if (!cls || cls.workspace_id !== t.workspace.id) return NextResponse.json({ error: "Class not found." }, { status: 404 });
  }

  let questions: QuizQuestion[] = [];
  let skipped: number[] = [];
  let text = "";
  let usedAI = false;
  if (mode === "file") {
    const file = form.get("file");
    if (!(file instanceof File) || !file.size) return NextResponse.json({ error: "Choose a file first." }, { status: 400 });
    if (file.size > MAX_BYTES) return NextResponse.json({ error: "That file is over 8 MB." }, { status: 400 });
    const ext = file.name.toLowerCase().split(".").pop() || "";
    const buf = Buffer.from(await file.arrayBuffer());
    try {
      if (ext === "xlsx") {
        const { readSheet } = await import("read-excel-file/node");
        ({ questions, skipped } = parseQuestionRows(await readSheet(buf) as unknown[][]));
      } else if (ext === "csv") {
        ({ questions, skipped } = parseQuestionRows(parseCsv(buf.toString("utf8"))));
      } else if (ext === "docx" || ext === "pdf" || ext === "txt" || ext === "md") {
        text = (await extractPages(buf, ext === "docx" ? "docx" : ext === "pdf" ? "pdf" : "text")).map((p) => p.text).join("\n\n");
        ({ questions, skipped } = parseQuestionText(text));
      } else {
        return NextResponse.json({ error: "Use a Word (.docx), Excel (.xlsx), CSV, PDF or text file." }, { status: 400 });
      }
    } catch {
      return NextResponse.json({ error: "We couldn't open that file. Try saving it again as .docx or .xlsx." }, { status: 400 });
    }
  } else if (mode === "paste") {
    text = String(form.get("text") || "").slice(0, 60000);
    if (text.trim().length < 10) return NextResponse.json({ error: "Paste your questions first." }, { status: 400 });
    ({ questions, skipped } = parseQuestionText(text));
  }

  // nothing matched our format: let the AI copy the questions out of the messy document
  if ((mode === "file" || mode === "paste") && !questions.length) {
    if (!text.trim() || !allowAI) return NextResponse.json({ error: "We couldn't find any questions in the expected format. Check the example, or turn on \"Let AI read it\"." }, { status: 400 });
    try {
      await assertWithinLimit(t.workspace.id, "ai_calls_per_day");
      questions = await aiReadQuestions(text, t.workspace.id);
      usedAI = true;
      skipped = [];
    } catch (e) {
      return NextResponse.json({ error: e instanceof LimitError ? e.message : (e as Error).message }, { status: 502 });
    }
    if (!questions.length) return NextResponse.json({ error: "We couldn't find any objective questions in that document." }, { status: 400 });
  }
  questions = questions.slice(0, 120);

  const { data: quiz, error } = await db.from("sh_quizzes").insert({
    workspace_id: t.workspace.id, class_id: classId, lesson_id: null, title, subject, created_by: t.id,
    settings: { ...DEFAULT_SETTINGS, show_answers: false, time_limit_min: questions.length ? Math.max(10, Math.min(120, Math.round(questions.length * 1.2 / 5) * 5)) : 30 },
  }).select("id").single();
  if (error || !quiz) return NextResponse.json({ error: "Couldn't create the exam." }, { status: 500 });
  if (questions.length) {
    const { error: qe } = await db.from("sh_questions").insert(questions.map((q, i) => ({
      id: q.id, quiz_id: quiz.id, position: i, type: q.type, prompt: q.prompt, options: q.options, answer: q.answer,
      explanation: q.explanation || null, source_page: q.source_page, concept: q.concept || subject,
    })));
    if (qe) {
      await db.from("sh_quizzes").delete().eq("id", quiz.id);
      return NextResponse.json({ error: "Couldn't save the questions." }, { status: 500 });
    }
  }
  await recordUsage(t.workspace.id, "exam_created", 1, { quiz: quiz.id, mode, count: questions.length, usedAI });
  return NextResponse.json({ id: quiz.id, count: questions.length, skipped, usedAI });
}
