"use client";

import { CheckCircle2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/** Exam hall: after submitting, the computer resets for the next student. */
export default function HallDone({ name, title, score }: { name: string; title: string; score: { score: number; max: number } | null }) {
  const [left, setLeft] = useState(20);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const t = setInterval(() => setLeft((s) => { if (s <= 1) { form.current?.submit(); return 0; } return s - 1; }), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="fixed inset-0 z-[90] bg-navy text-white grid place-items-center px-5 text-center">
      <div>
        <CheckCircle2 size={64} className="mx-auto text-ok" />
        <h1 className="h-display text-4xl sm:text-5xl mt-6">Exam submitted</h1>
        <p className="text-white/70 mt-3 text-lg">Well done, {name.split(" ")[0]}. Your answers for <span className="font-bold text-white">{title}</span> are saved.</p>
        {score && <p className="mt-5 text-3xl font-extrabold tnum">{score.score}/{score.max}</p>}
        <p className="mt-6 text-white/60">Please leave the computer for the next student.</p>
        <form ref={form} action="/api/hall/next" method="post">
          <button className="btn mt-8 !bg-sun !text-navy !text-lg !px-8 !py-4">Next student ({left})</button>
        </form>
      </div>
    </div>
  );
}
