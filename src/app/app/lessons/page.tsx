import { Hourglass } from "lucide-react";
import Link from "next/link";

export const metadata = { title: "Lessons" };

export default function Page() {
  return (
    <section className="glow-hero min-h-[60vh]">
      <div className="mx-auto max-w-lg px-5 py-16">
        <div className="card-lg p-8 text-center">
          <span className="inline-grid place-items-center w-14 h-14 rounded-2xl bg-brand-50 text-brand-500"><Hourglass size={24} /></span>
          <h1 className="text-2xl font-extrabold tracking-tight mt-5">Lessons</h1>
          <p className="mt-2 text-muted">Upload notes and Studyhall drafts summaries, key terms and quizzes. Arriving in the next update.</p>
          <Link href="/app" className="btn btn-primary mt-7">Back to classes</Link>
        </div>
      </div>
    </section>
  );
}
