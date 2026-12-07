"use client";

import { ClipboardCheck, Sparkles, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const TYPES = [
  { id: "mcq", label: "Multiple choice" },
  { id: "tf", label: "True / false" },
  { id: "short", label: "Short answer" },
];
const STEPS = ["Reading the lesson", "Writing questions", "Checking answers against the notes", "Adding explanations"];

export default function CreateQuiz({ lessonId }: { lessonId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(10);
  const [types, setTypes] = useState<string[]>(["mcq", "tf", "short"]);
  const [difficulty, setDifficulty] = useState("mixed");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!busy) return;
    setStep(0);
    const t = setInterval(() => setStep((s) => Math.min(STEPS.length - 1, s + 1)), 3500);
    return () => clearInterval(t);
  }, [busy]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!types.length) return setError("Pick at least one question type.");
    setBusy(true);
    setError(null);
    const r = await fetch("/api/quizzes", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lessonId, count, types, difficulty }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      setBusy(false);
      return setError(d.error || "Something went wrong. Please try again.");
    }
    router.push(`/app/quizzes/${d.id}?new=1`);
  }

  const toggle = (id: string) => setTypes((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]));

  return (
    <>
      <button onClick={() => setOpen(true)} className="btn btn-brand"><ClipboardCheck size={17} /> Make an exam</button>
      {open && (
        <div className="fixed inset-0 z-[70] grid items-end sm:place-items-center bg-navy/40 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="cq-title" onClick={() => !busy && setOpen(false)}>
          <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="w-full sm:max-w-md bg-white rounded-t-[28px] sm:rounded-[28px] p-6 shadow-card rise">
            {busy ? (
              <div className="py-6 text-center" aria-live="polite">
                <span className="inline-grid place-items-center w-16 h-16 rounded-2xl bg-brand-50 text-brand-500"><Sparkles size={28} className="beat" /></span>
                <p className="mt-5 text-xl font-extrabold tracking-tight">Drafting your quiz</p>
                <ul className="mt-5 space-y-2.5 text-left max-w-xs mx-auto">
                  {STEPS.map((s, i) => (
                    <li key={s} className={`flex items-center gap-2.5 text-sm font-semibold ${i <= step ? "text-ink" : "text-muted/60"}`}>
                      <span className={`w-2 h-2 rounded-full ${i < step ? "bg-ok" : i === step ? "bg-brand-500 beat" : "bg-line-2"}`} />{s}
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-muted mt-6">Usually 10–25 seconds. You&apos;ll review every question before students see it.</p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <h2 id="cq-title" className="text-xl font-extrabold tracking-tight">Make an exam from this lesson</h2>
                  <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="grid place-items-center w-9 h-9 rounded-full hover:bg-brand-50"><X size={18} /></button>
                </div>
                <p className="text-sm text-muted mt-1">The AI drafts questions from this lesson only. You approve them.</p>

                <p className="text-sm font-semibold mt-5">Number of questions</p>
                <div className="mt-2 grid grid-cols-4 gap-2" role="radiogroup" aria-label="Number of questions">
                  {[5, 10, 15, 20].map((n) => (
                    <button key={n} type="button" role="radio" aria-checked={count === n} data-active={count === n} onClick={() => setCount(n)} className="chip justify-center">{n}</button>
                  ))}
                </div>

                <p className="text-sm font-semibold mt-5">Question types</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {TYPES.map((x) => (
                    <button key={x.id} type="button" aria-pressed={types.includes(x.id)} data-active={types.includes(x.id)} onClick={() => toggle(x.id)} className="chip">{x.label}</button>
                  ))}
                </div>

                <p className="text-sm font-semibold mt-5">Difficulty</p>
                <div className="mt-2 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Difficulty">
                  {[["easy", "Easy"], ["mixed", "Mixed"], ["hard", "Challenging"]].map(([id, label]) => (
                    <button key={id} type="button" role="radio" aria-checked={difficulty === id} data-active={difficulty === id} onClick={() => setDifficulty(id)} className="chip justify-center">{label}</button>
                  ))}
                </div>

                {error && <p role="alert" className="mt-4 rounded-xl bg-crit-bg text-crit text-sm font-medium px-3 py-2.5">{error}</p>}
                <button className="btn btn-primary w-full mt-6"><Sparkles size={17} /> Draft {count} questions</button>
              </>
            )}
          </form>
        </div>
      )}
    </>
  );
}
