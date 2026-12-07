"use client";

import { ArrowRight, Lock, X } from "lucide-react";
import { useState } from "react";

interface Props { exam: { title: string; subject: string | null; open: boolean; minutes: number; questions: number; className: string; school: string } }

/** The lab computer's only screen between students. */
export default function HallLogin({ exam }: Props) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exitOpen, setExitOpen] = useState(false);
  const [pin, setPin] = useState("");

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const r = await fetch("/api/hall/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setBusy(false); return setError(d.error || "Something went wrong."); }
    window.location.href = d.url;
  }
  async function exit() {
    const r = await fetch("/api/hall/exit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ pin }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return setError(d.error || "Wrong PIN.");
    window.location.href = d.url;
  }
  const pretty = (v: string) => { const s = v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6); return s.length > 3 ? `${s.slice(0, 3)}-${s.slice(3)}` : s; };

  return (
    <div className="fixed inset-0 z-[90] bg-navy text-white overflow-y-auto">
      <div className="absolute inset-0 dot-grid opacity-[0.07] pointer-events-none" />
      <div className="relative min-h-full flex flex-col items-center justify-center px-5 py-10">
        <p className="text-sm font-bold text-white/50">{exam.school}</p>
        <p className="mt-6 text-sm font-extrabold text-sun tracking-wide">{(exam.subject || "EXAM").toUpperCase()} · {exam.className.toUpperCase()}</p>
        <h1 className="h-display text-4xl sm:text-6xl text-center mt-2 max-w-3xl">{exam.title}</h1>
        <p className="text-white/60 mt-3">{exam.questions} questions · {exam.minutes ? `${exam.minutes} minutes` : "no time limit"}</p>
        {exam.open ? (
          <form onSubmit={login} className="mt-10 w-full max-w-md">
            <label htmlFor="exam-no" className="block text-center text-lg font-bold">Type your exam number</label>
            <input id="exam-no" autoFocus autoComplete="off" autoCapitalize="characters" spellCheck={false} value={code} onChange={(e) => setCode(pretty(e.target.value))}
              className="mt-4 w-full rounded-3xl bg-white text-navy text-center text-4xl sm:text-5xl font-extrabold tracking-[0.2em] py-5 outline-none focus:ring-4 focus:ring-sun/60" placeholder="K7P-Q2M" />
            {error && <p role="alert" className="mt-4 rounded-2xl bg-crit/25 px-4 py-3 text-center font-semibold">{error}</p>}
            <button disabled={busy || code.length < 7} className="btn w-full mt-5 !bg-sun !text-navy !text-lg !py-4 disabled:opacity-40">{busy ? "Checking…" : <>Start my exam <ArrowRight size={20} /></>}</button>
          </form>
        ) : <p className="mt-10 rounded-2xl bg-white/10 px-5 py-4 font-semibold">This exam is closed. Call your supervisor.</p>}
        <div className="mt-16">
          {!exitOpen ? (
            <button onClick={() => setExitOpen(true)} className="text-xs font-semibold text-white/35 hover:text-white/70 inline-flex items-center gap-1.5"><Lock size={12} /> Supervisor</button>
          ) : (
            <div className="flex items-center gap-2 rounded-2xl bg-white/10 p-2">
              <label htmlFor="sup-pin" className="sr-only">Supervisor PIN</label>
              <input id="sup-pin" inputMode="numeric" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} className="w-24 rounded-xl bg-white text-navy text-center font-extrabold tracking-[0.4em] py-2" placeholder="PIN" />
              <button onClick={exit} className="btn btn-sm !bg-white !text-navy">Close exam mode</button>
              <button onClick={() => { setExitOpen(false); setPin(""); }} aria-label="Cancel" className="grid place-items-center w-9 h-9 rounded-full hover:bg-white/10"><X size={16} /></button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
