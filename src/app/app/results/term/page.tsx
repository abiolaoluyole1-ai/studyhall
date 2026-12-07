import { ArrowLeft, Settings2 } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTeacher } from "@/lib/auth";
import { currentTerm, defaultTermName } from "@/lib/grades";
import TermForm from "./TermForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Term settings" };

export default async function TermPage() {
  const t = await getTeacher();
  if (!t) redirect("/login?next=/app/results/term");
  const term = await currentTerm(t.workspace.id);
  return (
    <div className="pb-14">
      <section className="glow-hero">
        <div className="mx-auto max-w-2xl px-5 pt-6 pb-6 rise">
          <Link href="/app/results" className="flex w-fit items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft size={16} /> Results</Link>
          <p className="eyebrow mt-5"><Settings2 size={15} /> Term settings</p>
          <h1 className="h-display text-3xl sm:text-5xl mt-2">How your school scores</h1>
          <p className="text-muted mt-2">Set this once. Every class uses it for the gradebook and report cards.</p>
        </div>
      </section>
      <div className="mx-auto max-w-2xl px-5 mt-6">
        <TermForm initial={{ name: term.name, components: term.components, grading: term.grading, resumes_on: term.resumes_on }} suggested={defaultTermName()} />
      </div>
    </div>
  );
}
