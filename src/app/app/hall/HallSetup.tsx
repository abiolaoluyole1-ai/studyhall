"use client";

import { ClipboardCheck, Lock, Play, Users } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

type Exam = { id: string; title: string; subject: string | null; classId: string; minutes: number; questions: number; attempts: number };

export default function HallSetup({ classes, exams }: { classes: { id: string; name: string }[]; exams: Exam[] }) {
  const [classId, setClassId] = useState("");
  const [examId, setExamId] = useState("");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const withExams = classes.filter((c) => exams.some((e) => e.classId === c.id));
  const classExams = exams.filter((e) => e.classId === classId);

  async function start() {
    setError(null);
    if (!/^\d{4}$/.test(pin)) return setError("Choose a 4-digit PIN. You'll need it to close exam mode later.");
    setBusy(true);
    const r = await fetch("/api/hall/open", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ quizId: examId, pin }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setBusy(false); return setError(d.error || "Couldn't start."); }
    window.location.href = d.url;
  }

  if (!withExams.length) {
    return (
      <div className="card-lg p-8 text-center">
        <ClipboardCheck size={26} className="mx-auto text-brand-500" />
        <p className="font-bold mt-3">No live exams yet</p>
        <p className="text-sm text-muted mt-1">Set an exam and publish it to a class first.</p>
        <Link href="/app/quizzes/new" className="btn btn-brand mt-5">Set an exam</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section>
        <p className="text-sm font-extrabold text-muted">1 · CLASS</p>
        <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-2">
          {withExams.map((c) => (
            <button key={c.id} onClick={() => { setClassId(c.id); setExamId(""); }} aria-pressed={classId === c.id}
              className={`rounded-2xl border-2 p-4 text-left font-bold ${classId === c.id ? "border-brand-500 bg-brand-50" : "border-line bg-white"}`}>
              <Users size={18} className="text-brand-500 mb-1.5" />{c.name}
            </button>
          ))}
        </div>
      </section>
      {classId && (
        <section className="rise">
          <p className="text-sm font-extrabold text-muted">2 · SUBJECT / EXAM</p>
          <div className="mt-2 grid gap-2">
            {classExams.map((e) => (
              <button key={e.id} onClick={() => setExamId(e.id)} aria-pressed={examId === e.id}
                className={`rounded-2xl border-2 p-4 text-left flex items-center gap-3 ${examId === e.id ? "border-brand-500 bg-brand-50" : "border-line bg-white"}`}>
                <span className="flex-1 min-w-0">
                  <span className="block text-xs font-bold text-brand-600">{e.subject || "Exam"}</span>
                  <span className="block font-extrabold truncate">{e.title}</span>
                  <span className="block text-xs text-muted">{e.questions} questions · {e.minutes ? `${e.minutes} min` : "no time limit"} · {e.attempts} written so far</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
      {examId && (
        <section className="rise card-lg p-5">
          <p className="text-sm font-extrabold text-muted">3 · SUPERVISOR PIN</p>
          <p className="text-sm mt-1">Pick any 4 digits. Students can&apos;t leave exam mode without it.</p>
          <div className="mt-3 flex gap-2">
            <label htmlFor="hall-pin" className="sr-only">Supervisor PIN</label>
            <div className="relative w-36">
              <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input id="hall-pin" inputMode="numeric" pattern="\d*" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} className="input !pl-10 tracking-[0.5em] font-extrabold" placeholder="••••" />
            </div>
            <button onClick={start} disabled={busy} className="btn btn-brand flex-1"><Play size={17} /> {busy ? "Starting…" : "Start exam on this computer"}</button>
          </div>
          {error && <p role="alert" className="mt-3 text-sm font-semibold text-crit">{error}</p>}
          <p className="text-xs text-muted mt-3">Do this on each lab computer. Students also can take exams on their own phones from their student page.</p>
        </section>
      )}
    </div>
  );
}
