"use client";

import { AlertTriangle, ArrowLeft, ArrowRight, Check, Clock, CloudOff, Flag, Grid3x3, Loader2, ShieldCheck, Timer, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { QuizSettings } from "@/lib/quizzes/types";

type Q = { id: string; type: "mcq" | "tf" | "short"; prompt: string; options: { i: number; text: string }[] };
type Answers = Record<string, number | string>;

interface Props {
  quiz: { id: string; title: string; className: string; count: number; settings: QuizSettings; dueAt: string | null; open: boolean };
  state: "new" | "resume" | "retake";
  lastScore: { score: number; max: number } | null;
  studentName: string;
  hall?: boolean;
}

const LETTERS = "ABCDEF";
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, s % 60)).padStart(2, "0")}`;

export default function QuizRunner({ quiz, state, lastScore, studentName, hall }: Props) {
  const router = useRouter();
  const [phase, setPhase] = useState<"intro" | "loading" | "running" | "review" | "submitting">("intro");
  const [error, setError] = useState<string | null>(null);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<Q[]>([]);
  const [answers, setAnswers] = useState<Answers>({});
  const [flags, setFlags] = useState<Set<string>>(new Set());
  const [idx, setIdx] = useState(0);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [left, setLeft] = useState<number | null>(null);
  const [tabSwitches, setTabSwitches] = useState(0);
  const [warn, setWarn] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [save, setSave] = useState<"idle" | "saving" | "saved" | "offline">("idle");
  const live = useRef({ answers, tabSwitches, attemptId, submitting: false });
  live.current.answers = answers;
  live.current.tabSwitches = tabSwitches;
  live.current.attemptId = attemptId;

  async function start() {
    setPhase("loading");
    setError(null);
    const r = await fetch("/api/attempts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ quizId: quiz.id, retake: state === "retake" }) });
    const d = await r.json().catch(() => ({}));
    if (d.submitted) return router.replace(`/q/${quiz.id}/result`);
    if (!r.ok) { setPhase("intro"); return setError(d.error || "Couldn't start the quiz. Check your connection and try again."); }
    let restored: Answers = d.answers || {};
    try {
      const local = JSON.parse(localStorage.getItem(`sh-quiz-${d.attemptId}`) || "null");
      if (local && typeof local === "object") restored = { ...restored, ...local };
    } catch { /* storage unavailable */ }
    setAttemptId(d.attemptId);
    setQuestions(d.questions);
    setAnswers(restored);
    setTabSwitches(d.tabSwitches || 0);
    if (d.deadline) setDeadline(new Date(d.deadline).getTime() - (new Date(d.serverNow).getTime() - Date.now()));
    const firstOpen = (d.questions as Q[]).findIndex((q) => restored[q.id] === undefined || restored[q.id] === "");
    setIdx(firstOpen < 0 ? 0 : firstOpen);
    setPhase("running");
  }

  const submit = useCallback(async (auto = false) => {
    const id = live.current.attemptId;
    if (!id || live.current.submitting) return;
    live.current.submitting = true;
    setPhase("submitting");
    for (let tries = 0; tries < 4; tries++) {
      try {
        const r = await fetch(`/api/attempts/${id}/submit`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ answers: live.current.answers, tabSwitches: live.current.tabSwitches, auto }) });
        if (r.ok) {
          try { localStorage.removeItem(`sh-quiz-${id}`); } catch { /* ignore */ }
          router.replace(`/q/${quiz.id}/result`);
          return;
        }
      } catch { /* retry */ }
      await new Promise((res) => setTimeout(res, 1500 * (tries + 1)));
    }
    live.current.submitting = false;
    setPhase("review");
    setError("We couldn't reach the server. Your answers are saved on this phone. Check your connection and tap Submit again.");
  }, [quiz.id, router]);

  // countdown
  useEffect(() => {
    if (!deadline || (phase !== "running" && phase !== "review")) return;
    const tick = () => {
      const s = Math.ceil((deadline - Date.now()) / 1000);
      setLeft(s);
      if (s <= 0) submit(true);
    };
    tick();
    const t = setInterval(tick, 500);
    return () => clearInterval(t);
  }, [deadline, phase, submit]);

  // autosave (debounced) + local backup
  useEffect(() => {
    if (!attemptId || phase === "intro" || phase === "loading") return;
    try { localStorage.setItem(`sh-quiz-${attemptId}`, JSON.stringify(answers)); } catch { /* ignore */ }
    setSave("saving");
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/attempts/${attemptId}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ answers, tabSwitches }) });
        if (r.status === 409) {
          const d = await r.json().catch(() => ({}));
          if (d.submitted) return router.replace(`/q/${quiz.id}/result`);
          if (d.timeUp) return submit(true);
        }
        setSave(r.ok ? "saved" : "offline");
      } catch { setSave("offline"); }
    }, 900);
    return () => clearTimeout(t);
  }, [answers, tabSwitches, attemptId, phase, quiz.id, router, submit]);

  // leaving the tab is recorded
  useEffect(() => {
    if (phase !== "running" && phase !== "review") return;
    const h = () => {
      if (document.visibilityState === "hidden") setTabSwitches((n) => n + 1);
      else setWarn(true);
    };
    document.addEventListener("visibilitychange", h);
    return () => document.removeEventListener("visibilitychange", h);
  }, [phase]);

  // warn before closing mid-quiz
  useEffect(() => {
    if (phase !== "running" && phase !== "review") return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [phase]);

  const answered = useMemo(() => questions.filter((q) => answers[q.id] !== undefined && answers[q.id] !== "").length, [questions, answers]);
  const q = questions[idx];
  const setAnswer = (id: string, v: number | string) => setAnswers((a) => ({ ...a, [id]: v }));
  const toggleFlag = (id: string) => setFlags((f) => { const n = new Set(f); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const low = left !== null && left <= 60;
  const mid = left !== null && !low && quiz.settings.time_limit_min > 0 && left <= quiz.settings.time_limit_min * 60 * 0.2;

  // ---------- intro ----------
  if (phase === "intro" || phase === "loading") {
    const rules = [
      quiz.settings.time_limit_min ? `${quiz.settings.time_limit_min} minutes. The timer keeps running if you leave, and the quiz submits itself when time is up.` : "No time limit. Take your time.",
      quiz.settings.one_attempt ? "One attempt only, so check your answers before you submit." : "You can retake this quiz to improve your score.",
      "Your answers save as you go, even if your phone goes off.",
      "Leaving this screen is recorded and your teacher can see it.",
    ];
    return (
      <section className="min-h-[85vh] bg-navy text-white relative overflow-hidden">
        <div className="absolute inset-0 dot-grid opacity-[0.07] pointer-events-none" />
        <div className="relative mx-auto max-w-lg px-5 pt-8 pb-16">
          {hall ? (
            <form action="/api/hall/next" method="post"><button className="inline-flex items-center gap-1.5 text-sm font-semibold text-white/60 hover:text-white"><ArrowLeft size={16} /> Not {studentName.split(" ")[0]}? Go back</button></form>
          ) : <Link href="/me" className="inline-flex items-center gap-1.5 text-sm font-semibold text-white/60 hover:text-white"><ArrowLeft size={16} /> My classes</Link>}
          <p className="mt-8 text-sm font-semibold text-sun">{quiz.className}</p>
          <h1 className="h-display text-4xl sm:text-5xl mt-2">{quiz.title}</h1>
          <div className="mt-6 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-2xl bg-white/[0.07] px-2 py-3"><p className="text-2xl font-extrabold tnum">{quiz.count}</p><p className="text-xs text-white/60">questions</p></div>
            <div className="rounded-2xl bg-white/[0.07] px-2 py-3"><p className="text-2xl font-extrabold tnum">{quiz.settings.time_limit_min || "∞"}</p><p className="text-xs text-white/60">{quiz.settings.time_limit_min ? "minutes" : "no limit"}</p></div>
            <div className="rounded-2xl bg-white/[0.07] px-2 py-3"><p className="text-2xl font-extrabold tnum">{quiz.settings.one_attempt ? "1" : "∞"}</p><p className="text-xs text-white/60">{quiz.settings.one_attempt ? "attempt" : "attempts"}</p></div>
          </div>
          <ul className="mt-6 space-y-3">
            {rules.map((r) => <li key={r} className="flex gap-3 text-sm text-white/85"><ShieldCheck size={18} className="text-sun shrink-0 mt-0.5" />{r}</li>)}
          </ul>
          {quiz.dueAt && <p className="mt-5 text-sm text-white/60 inline-flex items-center gap-2"><Clock size={15} /> Due {new Date(quiz.dueAt).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</p>}
          {state === "retake" && lastScore && <p className="mt-5 rounded-2xl bg-white/[0.07] px-4 py-3 text-sm">Your last score: <span className="font-bold">{lastScore.score}/{lastScore.max}</span>. Your best score is kept.</p>}
          {error && <p role="alert" className="mt-5 rounded-2xl bg-crit/20 text-white text-sm font-medium px-4 py-3">{error}</p>}
          {quiz.open ? (
            <button onClick={start} disabled={phase === "loading"} className="btn w-full mt-8 !bg-sun !text-navy !text-base !py-4">
              {phase === "loading" ? <><Loader2 size={18} className="animate-spin" /> Getting your questions…</> : state === "resume" ? "Continue quiz" : state === "retake" ? "Retake quiz" : `Start quiz, ${studentName.split(" ")[0]}`}
            </button>
          ) : <p className="mt-8 rounded-2xl bg-white/[0.07] px-4 py-3 text-sm">This quiz is closed.</p>}
          {state === "retake" && <Link href={`/q/${quiz.id}/result`} className="block text-center text-sm font-semibold text-white/70 mt-4">See my last result</Link>}
        </div>
      </section>
    );
  }

  if (phase === "submitting") {
    return (
      <div className="fixed inset-0 z-[90] bg-navy text-white grid place-items-center px-6 text-center">
        <div>
          <Loader2 size={36} className="animate-spin mx-auto text-sun" />
          <p className="mt-5 text-2xl font-extrabold tracking-tight">Marking your quiz</p>
          <p className="text-white/60 mt-1">Just a moment…</p>
        </div>
      </div>
    );
  }

  // ---------- running / review (full-screen focus mode) ----------
  return (
    <div className="fixed inset-0 z-[80] bg-bg flex flex-col">
      <header className="shrink-0 bg-navy text-white">
        <div className="mx-auto max-w-2xl px-4 h-14 flex items-center gap-3">
          <p className="flex-1 min-w-0 text-sm font-bold truncate">{quiz.title}</p>
          <span className="text-xs text-white/60 inline-flex items-center gap-1.5" aria-live="polite">
            {save === "offline" ? <><CloudOff size={14} className="text-sun" /> Offline, saved on phone</> : save === "saving" ? "Saving…" : save === "saved" ? <><Check size={14} /> Saved</> : null}
          </span>
          {left !== null && (
            <span role="timer" aria-label={`${fmt(left)} left`} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-extrabold tnum ${low ? "bg-crit text-white beat" : mid ? "bg-sun text-navy" : "bg-white/10"}`}>
              <Timer size={15} /> {fmt(Math.max(0, left))}
            </span>
          )}
        </div>
        <div className="mx-auto max-w-2xl px-4 pb-3 flex gap-1" aria-hidden="true">
          {questions.map((x, i) => (
            <span key={x.id} className={`h-1.5 flex-1 rounded-full ${i === idx && phase === "running" ? "bg-sun" : answers[x.id] !== undefined && answers[x.id] !== "" ? "bg-white/70" : "bg-white/15"}`} />
          ))}
        </div>
      </header>

      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-2xl px-4 py-6">
          {phase === "review" ? (
            <div className="rise">
              <h2 className="h-section text-3xl">Ready to submit?</h2>
              <p className="text-muted mt-2">You&apos;ve answered <span className="font-bold text-ink">{answered} of {questions.length}</span>. Tap a number to go back to it.</p>
              <div className="mt-6 grid grid-cols-5 sm:grid-cols-8 gap-2">
                {questions.map((x, i) => {
                  const done = answers[x.id] !== undefined && answers[x.id] !== "";
                  return (
                    <button key={x.id} onClick={() => { setIdx(i); setPhase("running"); }} aria-label={`Question ${i + 1}${done ? ", answered" : ", not answered"}${flags.has(x.id) ? ", flagged" : ""}`}
                      className={`relative aspect-square rounded-2xl text-sm font-extrabold tnum border-2 ${done ? "bg-navy text-white border-navy" : "bg-white border-dashed border-line-2 text-muted"}`}>
                      {i + 1}{flags.has(x.id) && <Flag size={11} className="absolute top-1 right-1 text-sun fill-sun" />}
                    </button>
                  );
                })}
              </div>
              {answered < questions.length && <p className="mt-5 rounded-2xl bg-sun-bg text-[#7a4d00] text-sm font-medium px-4 py-3 flex gap-2"><AlertTriangle size={17} className="shrink-0 mt-0.5" /> {questions.length - answered} question{questions.length - answered === 1 ? " is" : "s are"} still blank. Blank answers are marked wrong.</p>}
              {error && <p role="alert" className="mt-4 rounded-2xl bg-crit-bg text-crit text-sm font-medium px-4 py-3">{error}</p>}
            </div>
          ) : q && (
            <div key={q.id} className="rise">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-bold text-brand-600">Question {idx + 1} <span className="text-muted font-semibold">of {questions.length}</span></p>
                <button onClick={() => toggleFlag(q.id)} aria-pressed={flags.has(q.id)} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold border ${flags.has(q.id) ? "bg-sun-bg border-sun text-[#7a4d00]" : "border-line text-muted"}`}>
                  <Flag size={13} className={flags.has(q.id) ? "fill-sun text-sun" : ""} /> {flags.has(q.id) ? "Flagged" : "Flag for later"}
                </button>
              </div>
              <h2 className="mt-4 text-[1.35rem] sm:text-2xl font-extrabold leading-snug tracking-tight">{q.prompt}</h2>
              {q.type === "short" ? (
                <div className="mt-6">
                  <label htmlFor="short-answer" className="text-sm font-semibold text-muted">Your answer</label>
                  <input id="short-answer" autoComplete="off" autoCapitalize="none" spellCheck={false} value={String(answers[q.id] ?? "")} onChange={(e) => setAnswer(q.id, e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (idx < questions.length - 1) setIdx(idx + 1); else setPhase("review"); } }}
                    className="input mt-2 !text-lg !py-4" placeholder="Type a short answer" maxLength={200} />
                  <p className="text-xs text-muted mt-2">A word or short phrase. Small spelling slips are forgiven.</p>
                </div>
              ) : (
                <div className={`mt-6 grid gap-3 ${q.type === "tf" ? "grid-cols-2" : "grid-cols-1"}`} role="radiogroup" aria-label={`Answer for question ${idx + 1}`}>
                  {q.options.map((o, k) => {
                    const on = answers[q.id] === o.i;
                    return (
                      <button key={o.i} role="radio" aria-checked={on} onClick={() => setAnswer(q.id, o.i)}
                        className={`group flex items-center gap-3 rounded-2xl border-2 px-4 text-left transition active:scale-[0.99] ${q.type === "tf" ? "py-6 justify-center text-lg font-extrabold" : "py-4"} ${on ? "border-brand-500 bg-brand-50 shadow-[0_8px_24px_-12px_rgba(52,97,255,0.6)]" : "border-line bg-white hover:border-brand-200"}`}>
                        {q.type === "mcq" && <span className={`grid place-items-center shrink-0 w-9 h-9 rounded-xl text-sm font-extrabold ${on ? "bg-brand-500 text-white" : "bg-brand-50 text-brand-600"}`}>{on ? <Check size={17} /> : LETTERS[k]}</span>}
                        <span className={q.type === "mcq" ? "font-semibold leading-snug" : ""}>{o.text}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      <footer className="shrink-0 border-t border-line bg-white" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        <div className="mx-auto max-w-2xl px-4 py-3 flex items-center gap-2">
          {phase === "review" ? (
            <>
              <button onClick={() => setPhase("running")} className="btn btn-ghost"><ArrowLeft size={17} /> Back</button>
              <button onClick={() => submit(false)} className="btn btn-brand flex-1 !py-3.5">Submit quiz</button>
            </>
          ) : (
            <>
              <button onClick={() => setIdx(Math.max(0, idx - 1))} disabled={idx === 0} aria-label="Previous question" className="btn btn-ghost !px-4"><ArrowLeft size={18} /></button>
              <button onClick={() => setNavOpen(true)} className="btn btn-soft !px-4" aria-label="All questions"><Grid3x3 size={17} /> <span className="tnum">{answered}/{questions.length}</span></button>
              {idx < questions.length - 1 ? (
                <button onClick={() => setIdx(idx + 1)} className="btn btn-primary flex-1 !py-3.5">Next <ArrowRight size={17} /></button>
              ) : (
                <button onClick={() => setPhase("review")} className="btn btn-brand flex-1 !py-3.5">Review &amp; submit</button>
              )}
            </>
          )}
        </div>
      </footer>

      {navOpen && (
        <div className="fixed inset-0 z-[85] grid items-end bg-navy/40 backdrop-blur-sm" onClick={() => setNavOpen(false)} role="dialog" aria-modal="true" aria-label="All questions">
          <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-t-[28px] p-5 rise mx-auto w-full max-w-2xl" style={{ paddingBottom: "max(20px, env(safe-area-inset-bottom))" }}>
            <div className="flex items-center justify-between"><p className="font-extrabold">Jump to a question</p><button onClick={() => setNavOpen(false)} aria-label="Close" className="grid place-items-center w-9 h-9 rounded-full hover:bg-brand-50"><X size={18} /></button></div>
            <div className="mt-4 grid grid-cols-6 sm:grid-cols-10 gap-2">
              {questions.map((x, i) => {
                const done = answers[x.id] !== undefined && answers[x.id] !== "";
                return (
                  <button key={x.id} onClick={() => { setIdx(i); setNavOpen(false); }} className={`relative aspect-square rounded-xl text-sm font-extrabold tnum border-2 ${i === idx ? "border-brand-500" : done ? "border-navy" : "border-dashed border-line-2"} ${done ? "bg-navy text-white" : "bg-white text-muted"}`}>
                    {i + 1}{flags.has(x.id) && <Flag size={10} className="absolute top-0.5 right-0.5 text-sun fill-sun" />}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 flex gap-4 text-xs text-muted"><span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-navy" /> Answered</span><span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded border-2 border-dashed border-line-2" /> Blank</span><span className="inline-flex items-center gap-1.5"><Flag size={11} className="text-sun fill-sun" /> Flagged</span></div>
            <button onClick={() => { setNavOpen(false); setPhase("review"); }} className="btn btn-brand w-full mt-5">Review &amp; submit</button>
          </div>
        </div>
      )}

      {warn && (
        <div className="fixed inset-0 z-[95] grid place-items-center bg-navy/60 backdrop-blur-sm px-5" role="alertdialog" aria-modal="true" aria-labelledby="warn-title">
          <div className="bg-white rounded-[28px] p-6 max-w-sm w-full text-center rise">
            <span className="inline-grid place-items-center w-14 h-14 rounded-2xl bg-sun-bg text-[#9a6200]"><AlertTriangle size={26} /></span>
            <p id="warn-title" className="mt-4 text-xl font-extrabold tracking-tight">You left the quiz</p>
            <p className="text-muted mt-2 text-sm">This has been recorded ({tabSwitches} time{tabSwitches === 1 ? "" : "s"}) and your teacher will see it. Stay on this screen until you submit.</p>
            <button onClick={() => setWarn(false)} className="btn btn-primary w-full mt-6">Back to my quiz</button>
          </div>
        </div>
      )}
    </div>
  );
}
