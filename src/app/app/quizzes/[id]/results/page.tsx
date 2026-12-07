import { ArrowLeft, ClipboardCheck } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTeacher } from "@/lib/auth";
import { quizResults } from "@/lib/quizzes/results";
import QuizTabs from "../QuizTabs";
import LiveResults from "./LiveResults";

export const dynamic = "force-dynamic";
export const metadata = { title: "Results" };

export default async function ResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await getTeacher();
  if (!t) redirect(`/login?next=/app/quizzes/${id}/results`);
  const r = await quizResults(id, t.workspace.id);
  if (!r) notFound();
  return (
    <div className="pb-12">
      <section className="glow-hero">
        <div className="mx-auto max-w-6xl px-5 pt-6 pb-6">
          <Link href="/app/quizzes" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft size={16} /> Quizzes</Link>
          <div className="mt-4 rise">
            <p className="eyebrow"><ClipboardCheck size={15} /> {r.className || "Quiz"} {r.quiz.status === "published" ? <span className="badge badge-ok">Live</span> : r.quiz.status === "closed" ? <span className="badge badge-info">Closed</span> : <span className="badge badge-sun">Draft</span>}</p>
            <h1 className="h-display text-3xl sm:text-5xl mt-2">{r.quiz.title}</h1>
            <QuizTabs id={id} active="results" submitted={r.stats.submitted} />
          </div>
        </div>
      </section>
      {r.quiz.status === "draft" ? (
        <div className="mx-auto max-w-lg px-5 mt-8 card-lg p-8 text-center">
          <p className="font-bold">This quiz isn&apos;t published yet</p>
          <p className="text-sm text-muted mt-1">Publish it to a class and results will appear here live as students submit.</p>
          <Link href={`/app/quizzes/${id}`} className="btn btn-primary mt-5">Go to the quiz</Link>
        </div>
      ) : <LiveResults initial={r} />}
    </div>
  );
}
