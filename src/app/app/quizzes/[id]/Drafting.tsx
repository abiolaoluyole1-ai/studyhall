"use client";

import { AlertTriangle, RotateCcw, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const STEPS = ["Reading the lesson", "Writing questions", "Checking answers against the notes", "Adding explanations"];

/** Shown while the AI drafts a quiz in the background, or when drafting failed. */
export default function Drafting({ id, failed, error, lesson }: { id: string; failed: boolean; error: string | null; lesson: { id: string; title: string } | null }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [slow, setSlow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (failed) return;
    const s = setInterval(() => setStep((x) => Math.min(STEPS.length - 1, x + 1)), 5000);
    const r = setInterval(() => router.refresh(), 3000);
    const w = setTimeout(() => setSlow(true), 45000);
    return () => { clearInterval(s); clearInterval(r); clearTimeout(w); };
  }, [failed, router]);

  async function retry() {
    setBusy(true);
    const r = await fetch(`/api/quizzes/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "retry" }) });
    if (!r.ok) { setMsg((await r.json().catch(() => ({}))).error || "Couldn't retry."); setBusy(false); return; }
    router.refresh();
  }
  async function remove() {
    setBusy(true);
    await fetch(`/api/quizzes/${id}`, { method: "DELETE" });
    router.push(lesson ? `/app/lessons/${lesson.id}` : "/app/quizzes");
  }

  return (
    <div className="mx-auto max-w-md px-5 py-12">
      <div className="card-lg p-8 text-center rise" aria-live="polite">
        {failed ? (
          <>
            <span className="inline-grid place-items-center w-16 h-16 rounded-2xl bg-sun-bg text-[#9a6200]"><AlertTriangle size={28} /></span>
            <p className="mt-5 text-xl font-extrabold tracking-tight">The AI couldn&apos;t finish this quiz</p>
            <p className="text-sm text-muted mt-2">{error || "Something went wrong."} Nothing was lost. Try again now, it usually works on the second go.</p>
            {msg && <p role="alert" className="mt-3 text-sm text-crit font-semibold">{msg}</p>}
            <div className="mt-6 grid gap-2">
              <button onClick={retry} disabled={busy} className="btn btn-brand"><RotateCcw size={16} /> Try again</button>
              <button onClick={remove} disabled={busy} className="btn btn-ghost">Delete this quiz</button>
            </div>
          </>
        ) : (
          <>
            <span className="inline-grid place-items-center w-16 h-16 rounded-2xl bg-brand-50 text-brand-500"><Sparkles size={28} className="beat" /></span>
            <p className="mt-5 text-xl font-extrabold tracking-tight">Drafting your quiz</p>
            <ul className="mt-5 space-y-2.5 text-left max-w-xs mx-auto">
              {STEPS.map((s, i) => (
                <li key={s} className={`flex items-center gap-2.5 text-sm font-semibold ${i <= step ? "text-ink" : "text-muted/60"}`}>
                  <span className={`w-2 h-2 rounded-full ${i < step ? "bg-ok" : i === step ? "bg-brand-500 beat" : "bg-line-2"}`} />{s}
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted mt-6">{slow ? "Google's AI is busy right now, so this is taking longer than usual. It keeps working, even if you leave this page." : "Usually 20–40 seconds. You can leave this page; the quiz will be waiting under Quizzes."}</p>
            {lesson && <Link href={`/app/lessons/${lesson.id}`} className="btn btn-ghost btn-sm mt-5">Back to the lesson</Link>}
          </>
        )}
      </div>
    </div>
  );
}
