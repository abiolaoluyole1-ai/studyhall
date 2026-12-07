import { ClipboardCheck, KeyRound, UserPlus } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getHall } from "@/lib/hall";
import { loadStudentQuiz } from "@/lib/quizzes/attempt";
import { getStudent } from "@/lib/student";
import { createAdminClient } from "@/lib/supabase/admin";
import QuizRunner from "./QuizRunner";

export const dynamic = "force-dynamic";
export const metadata = { title: "Quiz" };

function Gate({ title, body, children }: { title: string; body: string; children?: React.ReactNode }) {
  return (
    <section className="glow-hero min-h-[75vh]">
      <div className="mx-auto max-w-md px-5 py-14">
        <div className="card-lg p-8 text-center rise">
          <span className="inline-grid place-items-center w-14 h-14 rounded-2xl bg-brand-50 text-brand-500"><ClipboardCheck size={24} /></span>
          <h1 className="text-2xl font-extrabold tracking-tight mt-5">{title}</h1>
          <p className="mt-2 text-muted">{body}</p>
          {children}
        </div>
      </div>
    </section>
  );
}

export default async function QuizPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const student = await getStudent();
  const hall = await getHall();
  if (!student && hall) redirect(`/hall/${hall.quizId}`);
  if (!student) {
    return (
      <Gate title="Join your class first" body="This quiz is for students in a class. Join with the code your teacher gave you, or come back with your student code.">
        <div className="mt-7 grid gap-2">
          <Link href="/join" className="btn btn-primary"><UserPlus size={17} /> Join with a class code</Link>
          <Link href="/me" className="btn btn-ghost"><KeyRound size={17} /> I have a student code</Link>
        </div>
      </Gate>
    );
  }
  const quiz = await loadStudentQuiz(id, student.id);
  if (!quiz) {
    return (
      <Gate title="Quiz not available" body="This quiz doesn't exist, isn't published yet, or belongs to a class you haven't joined.">
        <Link href="/me" className="btn btn-primary mt-7">Go to my classes</Link>
      </Gate>
    );
  }
  const { data: attempt } = await createAdminClient().from("sh_attempts").select("id,submitted_at,score,max_score,attempt_no").eq("quiz_id", quiz.id).eq("student_id", student.id).maybeSingle();
  const canRetake = !!attempt?.submitted_at && !quiz.settings.one_attempt && quiz.status === "published" && !(quiz.due_at && new Date(quiz.due_at) < new Date());
  if (attempt?.submitted_at && !canRetake) redirect(`/q/${quiz.id}/result`);

  return (
    <QuizRunner
      quiz={{ id: quiz.id, title: quiz.title, className: quiz.className, count: quiz.questions.length, settings: quiz.settings, dueAt: quiz.due_at, open: quiz.status === "published" }}
      state={attempt?.submitted_at ? "retake" : attempt ? "resume" : "new"}
      lastScore={attempt?.submitted_at ? { score: attempt.score ?? 0, max: attempt.max_score ?? 0 } : null}
      studentName={student.display_name}
      hall={!!hall}
    />
  );
}
