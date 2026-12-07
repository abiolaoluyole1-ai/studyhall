import { NextResponse } from "next/server";
import { buildOrder, deadlineOf, finalizeAttempt, GRACE_S, loadStudentQuiz, OrderEntry, publicQuestions } from "@/lib/quizzes/attempt";
import { getStudent } from "@/lib/student";
import { createAdminClient } from "@/lib/supabase/admin";

/** Starts (or resumes, or retakes) the student's attempt and returns the questions without answers. */
export async function POST(req: Request) {
  const student = await getStudent();
  if (!student) return NextResponse.json({ error: "Join your class first." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const quiz = await loadStudentQuiz(String(b.quizId || ""), student.id);
  if (!quiz) return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
  const db = createAdminClient();
  const { data: existing } = await db.from("sh_attempts").select("*").eq("quiz_id", quiz.id).eq("student_id", student.id).maybeSingle();

  const canStartNew = () => {
    if (quiz.status !== "published") return "This quiz is closed.";
    if (quiz.due_at && new Date(quiz.due_at) < new Date()) return "The deadline for this quiz has passed.";
    if (!quiz.questions.length) return "This quiz has no questions yet.";
    return null;
  };

  let attempt = existing;
  if (attempt && !attempt.submitted_at) {
    const dl = deadlineOf(attempt.started_at, quiz.settings);
    if ((dl && Date.now() > dl.getTime() + GRACE_S * 1000) || quiz.status !== "published") {
      await finalizeAttempt(attempt, quiz, attempt.answers || {}, attempt.tab_switches || 0);
      return NextResponse.json({ submitted: true });
    }
  } else if (attempt) {
    if (quiz.settings.one_attempt || b.retake !== true) return NextResponse.json({ submitted: true });
    const problem = canStartNew();
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });
    const { data } = await db.from("sh_attempts").update({
      attempt_no: (attempt.attempt_no || 1) + 1, started_at: new Date().toISOString(), submitted_at: null, score: null, max_score: null,
      answers: {}, results: {}, tab_switches: 0, duration_s: null, question_order: buildOrder(quiz.questions, quiz.settings.shuffle),
    }).eq("id", attempt.id).select("*").single();
    attempt = data;
  } else {
    const problem = canStartNew();
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });
    const { data, error } = await db.from("sh_attempts").insert({ quiz_id: quiz.id, student_id: student.id, question_order: buildOrder(quiz.questions, quiz.settings.shuffle) }).select("*").single();
    if (error) {
      // two taps at once: use the row the other request created
      const { data: again } = await db.from("sh_attempts").select("*").eq("quiz_id", quiz.id).eq("student_id", student.id).maybeSingle();
      attempt = again;
    } else attempt = data;
  }
  if (!attempt) return NextResponse.json({ error: "Couldn't start the quiz. Try again." }, { status: 500 });
  await db.from("sh_students").update({ last_seen_at: new Date().toISOString() }).eq("id", student.id);

  let order = (attempt.question_order || []) as OrderEntry[];
  // questions the teacher added after this attempt began aren't in the order: append them
  const known = new Set(order.map((o) => o.q));
  const missing = quiz.questions.filter((q) => !known.has(q.id));
  if (missing.length) order = [...order, ...buildOrder(missing, false)];
  const dl = deadlineOf(attempt.started_at, quiz.settings);
  return NextResponse.json({
    attemptId: attempt.id,
    questions: publicQuestions(quiz.questions, order),
    answers: attempt.answers || {},
    tabSwitches: attempt.tab_switches || 0,
    deadline: dl ? dl.toISOString() : null,
    serverNow: new Date().toISOString(),
  });
}
