import Link from "next/link";

export default function QuizTabs({ id, active, submitted }: { id: string; active: "edit" | "results"; submitted?: number }) {
  const cls = (on: boolean) => `rounded-xl px-4 py-2 text-sm font-bold transition ${on ? "bg-navy text-white" : "text-muted hover:text-ink"}`;
  return (
    <nav aria-label="Quiz sections" className="mt-5 inline-flex gap-1 rounded-2xl bg-white/80 border border-line p-1">
      <Link href={`/app/quizzes/${id}`} aria-current={active === "edit" ? "page" : undefined} className={cls(active === "edit")}>Questions</Link>
      <Link href={`/app/quizzes/${id}/results`} aria-current={active === "results" ? "page" : undefined} className={cls(active === "results")}>
        Results{submitted ? <span className={`ml-1.5 rounded-full px-1.5 text-xs ${active === "results" ? "bg-sun text-navy" : "bg-brand-50 text-brand-600"}`}>{submitted}</span> : null}
      </Link>
    </nav>
  );
}
