"use client";

import { ArrowDown, ArrowLeft, ArrowUp, Check, CheckCircle2, CircleDot, ClipboardCheck, Copy, Lock, Pencil, Plus, Send, Sparkles, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import QuizTabs from "./QuizTabs";
import { QType, QuizQuestion, QuizSettings, sanitizeQuestion, TYPE_LABEL } from "@/lib/quizzes/types";

interface Props {
  quiz: {
    id: string; title: string; subject: string | null; status: "draft" | "published" | "closed"; class_id: string | null; lesson_id: string | null;
    due_at: string | null; settings: QuizSettings; questions: QuizQuestion[]; attemptCount: number; submittedCount: number;
  };
  classes: { id: string; name: string }[];
  isNew: boolean;
  imported?: { count: number; skipped: string[]; ai: boolean } | null;
  lesson: { id: string; title: string } | null;
}

const LETTERS = "ABCDEF";
const toLocal = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const blank = (type: QType): QuizQuestion => ({
  id: crypto.randomUUID(), type, prompt: "", explanation: "", source_page: null, concept: "",
  options: type === "mcq" ? ["", "", "", ""] : type === "tf" ? ["True", "False"] : [],
  answer: type === "mcq" ? { index: 0 } : type === "tf" ? { value: true } : { accepted: [] },
});

function Switch({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="w-full flex items-start gap-3 text-left py-3">
      <span className="flex-1 min-w-0"><span className="block text-sm font-semibold">{label}</span><span className="block text-xs text-muted mt-0.5">{hint}</span></span>
      <span className={`mt-0.5 shrink-0 w-11 h-6 rounded-full p-0.5 transition-colors ${checked ? "bg-brand-500" : "bg-line-2"}`}>
        <span className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : ""}`} />
      </span>
    </button>
  );
}

function QuestionView({ q }: { q: QuizQuestion }) {
  return (
    <>
      <p className="font-semibold text-[1.02rem] leading-snug mt-2.5">{q.prompt || <span className="text-muted italic">No question text yet</span>}</p>
      {q.type === "mcq" && (
        <ul className="mt-3 space-y-2">
          {q.options.map((o, i) => {
            const ok = q.answer.index === i;
            return (
              <li key={i} className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-sm ${ok ? "border-ok/40 bg-ok-bg font-semibold" : "border-line"}`}>
                <span className={`grid place-items-center shrink-0 w-6 h-6 rounded-full text-xs font-bold ${ok ? "bg-ok text-white" : "bg-brand-50 text-brand-600"}`}>{ok ? <Check size={13} /> : LETTERS[i]}</span>
                <span className="pt-0.5">{o || <span className="text-muted italic">Empty option</span>}</span>
              </li>
            );
          })}
        </ul>
      )}
      {q.type === "tf" && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {[true, false].map((v) => (
            <span key={String(v)} className={`rounded-xl border px-3 py-2.5 text-sm text-center ${q.answer.value === v ? "border-ok/40 bg-ok-bg font-bold text-ok" : "border-line text-muted"}`}>{v ? "True" : "False"}</span>
          ))}
        </div>
      )}
      {q.type === "short" && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-sm">
          <span className="text-muted mr-1">Accepted:</span>
          {(q.answer.accepted || []).map((a) => <span key={a} className="badge badge-ok !text-[0.8rem]">{a}</span>)}
        </div>
      )}
      {q.explanation && <p className="mt-3 rounded-xl bg-brand-50/70 px-3 py-2.5 text-sm text-ink-2"><span className="font-bold text-brand-600">Why: </span>{q.explanation}</p>}
    </>
  );
}

function QuestionEdit({ q, onChange }: { q: QuizQuestion; onChange: (q: QuizQuestion) => void }) {
  const uid = useId();
  const set = (patch: Partial<QuizQuestion>) => onChange({ ...q, ...patch });
  const changeType = (type: QType) => {
    if (type === q.type) return;
    const b = blank(type);
    onChange({ ...b, id: q.id, prompt: q.prompt, explanation: q.explanation, concept: q.concept, source_page: q.source_page });
  };
  return (
    <div className="mt-3 space-y-4">
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Question type">
        {(["mcq", "tf", "short"] as QType[]).map((t) => (
          <button key={t} type="button" role="radio" aria-checked={q.type === t} data-active={q.type === t} onClick={() => changeType(t)} className="chip justify-center whitespace-nowrap !text-xs !px-2">{{ mcq: "Choices", tf: "True / false", short: "Short answer" }[t]}</button>
        ))}
      </div>
      <div>
        <label htmlFor={`${uid}-p`} className="text-sm font-semibold">Question</label>
        <textarea id={`${uid}-p`} rows={3} value={q.prompt} onChange={(e) => set({ prompt: e.target.value })} className="input mt-1.5 resize-y" placeholder="Type the question" />
      </div>

      {q.type === "mcq" && (
        <fieldset>
          <legend className="text-sm font-semibold">Options <span className="font-normal text-muted">(tap the circle to mark the right one)</span></legend>
          <div className="mt-1.5 space-y-2">
            {q.options.map((o, i) => (
              <div key={i} className="flex items-center gap-2">
                <button type="button" aria-label={`Mark option ${LETTERS[i]} as correct`} aria-pressed={q.answer.index === i} onClick={() => set({ answer: { index: i } })}
                  className={`grid place-items-center shrink-0 w-9 h-9 rounded-full border-2 ${q.answer.index === i ? "border-ok bg-ok text-white" : "border-line-2 text-muted"}`}>
                  {q.answer.index === i ? <Check size={16} /> : <span className="text-xs font-bold">{LETTERS[i]}</span>}
                </button>
                <input value={o} aria-label={`Option ${LETTERS[i]}`} onChange={(e) => set({ options: q.options.map((x, j) => (j === i ? e.target.value : x)) })} className="input w-0 min-w-0 flex-1" placeholder={`Option ${LETTERS[i]}`} />
                {q.options.length > 2 && (
                  <button type="button" aria-label={`Remove option ${LETTERS[i]}`} onClick={() => {
                    const options = q.options.filter((_, j) => j !== i);
                    const idx = q.answer.index ?? 0;
                    set({ options, answer: { index: idx === i ? 0 : idx > i ? idx - 1 : idx } });
                  }} className="grid place-items-center shrink-0 w-9 h-9 rounded-full text-muted hover:bg-crit-bg hover:text-crit"><X size={16} /></button>
                )}
              </div>
            ))}
          </div>
          {q.options.length < 6 && <button type="button" onClick={() => set({ options: [...q.options, ""] })} className="btn btn-soft btn-sm mt-2"><Plus size={14} /> Add option</button>}
        </fieldset>
      )}

      {q.type === "tf" && (
        <fieldset>
          <legend className="text-sm font-semibold">Correct answer</legend>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            {[true, false].map((v) => (
              <button key={String(v)} type="button" aria-pressed={q.answer.value === v} onClick={() => set({ answer: { value: v } })}
                className={`rounded-xl border-2 px-3 py-2.5 text-sm font-bold ${q.answer.value === v ? "border-ok bg-ok-bg text-ok" : "border-line text-muted"}`}>{v ? "True" : "False"}</button>
            ))}
          </div>
        </fieldset>
      )}

      {q.type === "short" && (
        <div>
          <label htmlFor={`${uid}-a`} className="text-sm font-semibold">Accepted answers</label>
          <input id={`${uid}-a`} defaultValue={(q.answer.accepted || []).join(", ")} onChange={(e) => set({ answer: { accepted: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) } })} className="input mt-1.5" placeholder="e.g. mitochondria, mitochondrion" />
          <p className="text-xs text-muted mt-1">Separate with commas. Capital letters and extra spaces are ignored when marking.</p>
        </div>
      )}

      <div>
        <label htmlFor={`${uid}-e`} className="text-sm font-semibold">Explanation <span className="font-normal text-muted">(shown after submitting)</span></label>
        <textarea id={`${uid}-e`} rows={2} value={q.explanation} onChange={(e) => set({ explanation: e.target.value })} className="input mt-1.5 resize-y" placeholder="Why is this the right answer?" />
      </div>
      <div className="grid grid-cols-[1fr_6.5rem] gap-3">
        <div>
          <label htmlFor={`${uid}-c`} className="text-sm font-semibold">Topic</label>
          <input id={`${uid}-c`} value={q.concept} onChange={(e) => set({ concept: e.target.value })} className="input mt-1.5" placeholder="e.g. Organelles" />
        </div>
        <div>
          <label htmlFor={`${uid}-pg`} className="text-sm font-semibold">Page</label>
          <input id={`${uid}-pg`} type="number" min={1} inputMode="numeric" value={q.source_page ?? ""} onChange={(e) => set({ source_page: e.target.value ? Number(e.target.value) : null })} className="input mt-1.5" />
        </div>
      </div>
    </div>
  );
}

export default function QuizEditor({ quiz, classes, isNew, lesson, imported }: Props) {
  const router = useRouter();
  const uid = useId();
  const [title, setTitle] = useState(quiz.title);
  const [classId, setClassId] = useState(quiz.class_id || "");
  const [subject, setSubject] = useState(quiz.subject || "");
  const [due, setDue] = useState(toLocal(quiz.due_at));
  const [settings, setSettings] = useState<QuizSettings>(quiz.settings);
  const [questions, setQuestions] = useState<QuizQuestion[]>(quiz.questions);
  const [status, setStatus] = useState(quiz.status);
  const [editing, setEditing] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState<null | "save" | "publish" | "more" | "status" | "delete">(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const locked = quiz.attemptCount > 0;

  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  useEffect(() => {
    if (!msg || msg.kind === "err") return;
    const t = setTimeout(() => setMsg(null), 3500);
    return () => clearTimeout(t);
  }, [msg]);

  const touch = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); setDirty(true); };
  const updateQ = (id: string, q: QuizQuestion) => { setQuestions((qs) => qs.map((x) => (x.id === id ? q : x))); setDirty(true); };
  const move = (i: number, d: number) => {
    setQuestions((qs) => { const n = [...qs]; [n[i], n[i + d]] = [n[i + d], n[i]]; return n; });
    setDirty(true);
  };

  function firstInvalid() {
    const i = questions.findIndex((q) => !sanitizeQuestion(q, q.id));
    return i;
  }

  async function save(): Promise<boolean> {
    const bad = firstInvalid();
    if (bad >= 0) {
      setEditing(questions[bad].id);
      setMsg({ kind: "err", text: `Question ${bad + 1} is incomplete: it needs question text, ${questions[bad].type === "mcq" ? "at least 2 different options" : questions[bad].type === "short" ? "at least one accepted answer" : "a correct answer"}.` });
      document.getElementById(`q-${questions[bad].id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return false;
    }
    setBusy("save");
    const r = await fetch(`/api/quizzes/${quiz.id}`, {
      method: "PATCH", headers: { "content-type": "application/json" },
      body: JSON.stringify({ title, subject, class_id: classId || null, due_at: due ? new Date(due).toISOString() : null, settings, ...(locked ? {} : { questions }) }),
    });
    const d = await r.json().catch(() => ({}));
    setBusy(null);
    if (!r.ok) { setMsg({ kind: "err", text: d.error || "Couldn't save." }); return false; }
    setDirty(false);
    setEditing(null);
    setMsg({ kind: "ok", text: "Saved" });
    router.refresh();
    return true;
  }

  async function changeStatus(action: "publish" | "close" | "reopen") {
    if (dirty && !(await save())) return;
    setBusy(action === "publish" ? "publish" : "status");
    const r = await fetch(`/api/quizzes/${quiz.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ action }) });
    const d = await r.json().catch(() => ({}));
    setBusy(null);
    if (!r.ok) return setMsg({ kind: "err", text: d.error || "Something went wrong." });
    setStatus(d.status);
    setMsg({ kind: "ok", text: action === "publish" ? "Published to your class" : action === "close" ? "Quiz closed" : "Quiz reopened" });
    router.refresh();
  }

  async function addWithAI() {
    setBusy("more");
    setMsg(null);
    const r = await fetch(`/api/quizzes/${quiz.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "more", existing: questions.map((q) => q.prompt) }) });
    const d = await r.json().catch(() => ({}));
    setBusy(null);
    if (!r.ok) return setMsg({ kind: "err", text: d.error || "Couldn't add questions." });
    setQuestions((qs) => [...qs, ...d.questions]);
    setDirty(true);
    setMsg({ kind: "ok", text: `Added ${d.questions.length} questions. Review and save.` });
  }

  async function del() {
    setBusy("delete");
    const r = await fetch(`/api/quizzes/${quiz.id}`, { method: "DELETE" });
    if (r.ok) { setDirty(false); router.push("/app/quizzes"); router.refresh(); return; }
    setBusy(null);
    setMsg({ kind: "err", text: (await r.json().catch(() => ({}))).error || "Couldn't delete." });
  }

  const className = classes.find((c) => c.id === classId)?.name;
  const counts = questions.reduce((m, q) => ({ ...m, [q.type]: (m[q.type] || 0) + 1 }), {} as Record<string, number>);

  const statusBadge = status === "published" ? <span className="badge badge-ok">Live</span> : status === "closed" ? <span className="badge badge-info">Closed</span> : <span className="badge badge-sun">Draft</span>;

  return (
    <>
      <section className="glow-hero">
        <div className="mx-auto max-w-6xl px-5 pt-6 pb-7">
          <Link href={lesson ? `/app/lessons/${lesson.id}` : "/app/quizzes"} className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft size={16} /> {lesson ? lesson.title : "Exams"}</Link>
          <div className="mt-4 rise">
            <p className="eyebrow"><ClipboardCheck size={15} /> {subject || "Exam"} {statusBadge}</p>
            <label htmlFor={`${uid}-title`} className="sr-only">Exam title</label>
            <textarea id={`${uid}-title`} rows={1} value={title} maxLength={120} ref={(el) => { if (el) { el.style.height = "auto"; el.style.height = `${el.scrollHeight}px`; } }}
              onChange={(e) => { touch(setTitle)(e.target.value.replace(/\n/g, " ")); e.currentTarget.style.height = "auto"; e.currentTarget.style.height = `${e.currentTarget.scrollHeight}px`; }}
              className="h-display text-3xl sm:text-5xl mt-2 w-full resize-none overflow-hidden bg-transparent outline-none rounded-xl -mx-2 px-2 py-1 hover:bg-white/60 focus:bg-white focus:ring-2 focus:ring-brand-400" />
            <p className="text-sm text-muted mt-1">{questions.length} questions{settings.time_limit_min ? ` · ${settings.time_limit_min} min` : " · no time limit"}{className ? ` · ${className}` : ""}{quiz.attemptCount ? ` · ${quiz.attemptCount} attempt${quiz.attemptCount === 1 ? "" : "s"}` : ""}</p>
            <QuizTabs id={quiz.id} active="edit" submitted={quiz.submittedCount} />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 mt-6 grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6 items-start">
        <div className="min-w-0">
          {isNew && status === "draft" && !dirty && (
            <div className="card p-4 mb-4 flex gap-3 items-start border-brand-200 bg-brand-50/60 rise">
              <Sparkles size={20} className="text-brand-500 shrink-0 mt-0.5" />
              <p className="text-sm"><span className="font-bold">Your draft is ready.</span> Check each question, tap the pencil to change anything, then publish it to your class.</p>
            </div>
          )}
          {imported && !dirty && (
            <div className={`card p-4 mb-4 flex gap-3 items-start rise ${imported.skipped.length ? "border-sun/50 bg-sun-bg" : "border-ok/40 bg-ok-bg"}`}>
              <CheckCircle2 size={20} className={imported.skipped.length ? "text-[#9a6200] shrink-0 mt-0.5" : "text-ok shrink-0 mt-0.5"} />
              <p className="text-sm">
                {imported.count ? <><span className="font-bold">{imported.count} question{imported.count === 1 ? "" : "s"} imported{imported.ai ? " by the AI" : ""}.</span> Check the correct answers (green), then choose a class and publish.</> : <><span className="font-bold">Your exam is ready for questions.</span> Use the buttons below to add them.</>}
                {imported.skipped.length > 0 && <> <span className="font-bold">Skipped: question{imported.skipped.length === 1 ? "" : "s"} {imported.skipped.join(", ")}</span>, because they had no answer or no options. Add them below.</>}
              </p>
            </div>
          )}
          {locked && (
            <div className="card p-4 mb-4 flex gap-3 items-start border-sun/40 bg-sun-bg">
              <Lock size={18} className="text-[#9a6200] shrink-0 mt-0.5" />
              <p className="text-sm"><span className="font-bold">Questions are locked.</span> {quiz.attemptCount} student{quiz.attemptCount === 1 ? " has" : "s have"} started this quiz, so changing questions would make results unfair. You can still change the settings.</p>
            </div>
          )}

          <div className="flex items-center justify-between gap-3">
            <h2 className="h-section text-2xl">Questions <span className="text-muted font-bold tnum">{questions.length}</span></h2>
            <p className="text-xs text-muted hidden sm:block">{Object.entries(counts).map(([k, v]) => `${v} ${TYPE_LABEL[k as QType].toLowerCase()}`).join(" · ")}</p>
          </div>

          <ol className="mt-4 space-y-4">
            {questions.map((q, i) => {
              const isEditing = editing === q.id && !locked;
              const valid = !!sanitizeQuestion(q, q.id);
              return (
                <li key={q.id} id={`q-${q.id}`} className={`card p-5 scroll-mt-24 ${isEditing ? "ring-2 ring-brand-400" : ""} ${!valid && !isEditing ? "border-crit/40" : ""}`}>
                  <div className="flex items-center gap-2">
                    <span className="grid place-items-center w-8 h-8 rounded-full bg-navy text-white text-xs font-bold tnum shrink-0">{i + 1}</span>
                    <span className="flex-1 min-w-0"><span className="badge badge-brand">{TYPE_LABEL[q.type]}</span></span>
                    {!locked && (
                      <span className="flex items-center shrink-0">
                        {!isEditing && <>
                          <button type="button" aria-label={`Move question ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)} className="grid place-items-center w-9 h-9 rounded-full text-muted hover:bg-brand-50 disabled:opacity-30"><ArrowUp size={16} /></button>
                          <button type="button" aria-label={`Move question ${i + 1} down`} disabled={i === questions.length - 1} onClick={() => move(i, 1)} className="grid place-items-center w-9 h-9 rounded-full text-muted hover:bg-brand-50 disabled:opacity-30"><ArrowDown size={16} /></button>
                        </>}
                        <button type="button" aria-label={isEditing ? `Done editing question ${i + 1}` : `Edit question ${i + 1}`} onClick={() => setEditing(isEditing ? null : q.id)} className={`grid place-items-center w-9 h-9 rounded-full ${isEditing ? "bg-ok text-white" : "text-muted hover:bg-brand-50"}`}>{isEditing ? <Check size={16} /> : <Pencil size={15} />}</button>
                        <button type="button" aria-label={`Delete question ${i + 1}`} onClick={() => { setQuestions((qs) => qs.filter((x) => x.id !== q.id)); setDirty(true); }} className="grid place-items-center w-9 h-9 rounded-full text-muted hover:bg-crit-bg hover:text-crit"><Trash2 size={15} /></button>
                      </span>
                    )}
                  </div>
                  {(q.concept || q.source_page) && !isEditing && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {q.concept && <span className="badge badge-info">{q.concept}</span>}
                      {q.source_page && <span className="badge badge-info">Page {q.source_page}</span>}
                    </div>
                  )}
                  {isEditing ? <QuestionEdit q={q} onChange={(nq) => updateQ(q.id, nq)} /> : <QuestionView q={q} />}
                  {isEditing && <button type="button" onClick={() => setEditing(null)} className="btn btn-soft btn-sm mt-4"><Check size={14} /> Done</button>}
                  {!valid && !isEditing && <p className="mt-3 text-xs font-semibold text-crit">Incomplete: tap the pencil to finish this question.</p>}
                </li>
              );
            })}
          </ol>

          {!questions.length && (
            <div className="card-lg p-8 text-center">
              <span className="inline-grid place-items-center w-14 h-14 rounded-2xl bg-brand-50 text-brand-500"><CircleDot size={24} /></span>
              <p className="mt-4 font-bold">No questions yet</p>
              <p className="text-sm text-muted mt-1">Add your own, or let the AI draft some from the lesson.</p>
            </div>
          )}

          {!locked && (
            <div className="mt-4 flex flex-wrap gap-2">
              {(["mcq", "tf", "short"] as QType[]).map((t) => (
                <button key={t} type="button" onClick={() => { const b = blank(t); setQuestions((qs) => [...qs, b]); setEditing(b.id); setDirty(true); setTimeout(() => document.getElementById(`q-${b.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 50); }} className="btn btn-ghost btn-sm"><Plus size={14} /> {TYPE_LABEL[t]}</button>
              ))}
              {quiz.lesson_id && questions.length < 55 && (
                <button type="button" onClick={addWithAI} disabled={!!busy} className="btn btn-soft btn-sm"><Sparkles size={14} /> {busy === "more" ? "Drafting 5 more…" : "Add 5 with AI"}</button>
              )}
            </div>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <section className="card-lg p-5">
            <h2 className="font-extrabold">Publishing</h2>
            {status === "draft" && <p className="text-sm text-muted mt-1">Draft: only you can see it.</p>}
            {status === "published" && (
              <>
                <p className="text-sm mt-1"><span className="badge badge-ok mr-1.5">Live</span>Students in <span className="font-semibold">{className || "the class"}</span> see it in their portal.</p>
                <button type="button" onClick={async () => {
                  const url = `${window.location.origin}/q/${quiz.id}`;
                  try { await navigator.clipboard.writeText(url); setMsg({ kind: "ok", text: "Student link copied" }); } catch { setMsg({ kind: "ok", text: url }); }
                }} className="btn btn-soft btn-sm w-full mt-3"><Copy size={14} /> Copy student link</button>
              </>
            )}
            {status === "closed" && <p className="text-sm mt-1"><span className="badge badge-info mr-1.5">Closed</span>No new attempts. Results stay visible.</p>}

            <label htmlFor={`${uid}-cls`} className="block text-sm font-semibold mt-4">Class</label>
            <select id={`${uid}-cls`} value={classId} onChange={(e) => touch(setClassId)(e.target.value)} className="input mt-1.5">
              <option value="">Choose a class…</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {!classes.length && <p className="text-xs text-muted mt-1">Create a class first from the Classes page.</p>}

            <label htmlFor={`${uid}-subj`} className="block text-sm font-semibold mt-4">Subject</label>
            <input id={`${uid}-subj`} value={subject} maxLength={60} onChange={(e) => touch(setSubject)(e.target.value)} className="input mt-1.5" placeholder="e.g. Basic Science" />

            <label htmlFor={`${uid}-due`} className="block text-sm font-semibold mt-4">Due date <span className="font-normal text-muted">(optional)</span></label>
            <div className="mt-1.5 flex gap-2">
              <input id={`${uid}-due`} type="datetime-local" value={due} onChange={(e) => touch(setDue)(e.target.value)} className="input w-0 min-w-0 flex-1" />
              {due && <button type="button" onClick={() => touch(setDue)("")} aria-label="Clear due date" className="grid place-items-center shrink-0 w-11 rounded-2xl border border-line-2 text-muted"><X size={16} /></button>}
            </div>

            <div className="mt-5 grid gap-2">
              {status === "draft" && <button type="button" onClick={() => changeStatus("publish")} disabled={!!busy} className="btn btn-brand w-full"><Send size={16} /> {busy === "publish" ? "Publishing…" : "Publish to class"}</button>}
              {status === "published" && <button type="button" onClick={() => changeStatus("close")} disabled={!!busy} className="btn btn-ghost w-full">Close quiz</button>}
              {status === "closed" && <button type="button" onClick={() => changeStatus("reopen")} disabled={!!busy} className="btn btn-brand w-full">Reopen quiz</button>}
            </div>
          </section>

          <section className="card-lg p-5">
            <h2 className="font-extrabold">Exam settings</h2>
            <label htmlFor={`${uid}-tl`} className="block text-sm font-semibold mt-4">Time limit</label>
            <select id={`${uid}-tl`} value={settings.time_limit_min} onChange={(e) => touch(setSettings)({ ...settings, time_limit_min: Number(e.target.value) })} className="input mt-1.5">
              <option value={0}>No time limit</option>
              {[5, 10, 15, 20, 25, 30, 45, 60, 90].map((m) => <option key={m} value={m}>{m} minutes</option>)}
            </select>
            <div className="mt-2 divide-y divide-line">
              <Switch checked={settings.shuffle} onChange={(v) => touch(setSettings)({ ...settings, shuffle: v })} label="Shuffle questions" hint="Each student gets a different order. Stops copying." />
              <Switch checked={settings.one_attempt} onChange={(v) => touch(setSettings)({ ...settings, one_attempt: v })} label="One attempt only" hint="Students can't retake it to improve their score." />
              <Switch checked={settings.show_answers} onChange={(v) => touch(setSettings)({ ...settings, show_answers: v })} label="Show answers after submitting" hint="Students see the right answers and explanations." />
            </div>
            <p className="text-xs text-muted mt-2">Leaving the quiz tab is always recorded and shown in results.</p>
          </section>

          <section className="px-1">
            {!confirmDelete ? (
              <button type="button" onClick={() => setConfirmDelete(true)} className="text-sm font-semibold text-muted hover:text-crit inline-flex items-center gap-1.5"><Trash2 size={14} /> Delete quiz</button>
            ) : (
              <div className="card p-4">
                <p className="text-sm font-semibold">Delete this quiz{quiz.attemptCount ? ` and ${quiz.attemptCount} student result${quiz.attemptCount === 1 ? "" : "s"}` : ""}? This can&apos;t be undone.</p>
                <div className="mt-3 flex gap-2">
                  <button type="button" onClick={del} disabled={!!busy} className="btn btn-danger btn-sm">{busy === "delete" ? "Deleting…" : "Delete"}</button>
                  <button type="button" onClick={() => setConfirmDelete(false)} className="btn btn-ghost btn-sm">Cancel</button>
                </div>
              </div>
            )}
          </section>
        </aside>
      </div>

      {(dirty || msg) && (
        <div className="fixed inset-x-0 z-[60] px-4 bottom-[calc(96px+env(safe-area-inset-bottom))] md:bottom-6 pointer-events-none">
          <div className="mx-auto max-w-md pointer-events-auto rise" role="status" aria-live="polite">
            {dirty ? (
              <div className="flex items-center gap-3 rounded-full bg-navy text-white pl-5 pr-2 py-2 shadow-[0_18px_40px_-12px_rgba(15,29,74,0.6)]">
                <span className="flex-1 text-sm font-semibold">{msg?.kind === "err" ? <span className="text-[#ffb4b4]">{msg.text}</span> : "Unsaved changes"}</span>
                <button type="button" onClick={save} disabled={!!busy} className="btn btn-sm !bg-sun !text-navy shrink-0">{busy === "save" ? "Saving…" : "Save"}</button>
              </div>
            ) : msg && (
              <div className={`flex items-center gap-2.5 rounded-full px-5 py-3 text-sm font-semibold shadow-card ${msg.kind === "ok" ? "bg-ok text-white" : "bg-crit text-white"}`}>
                {msg.kind === "ok" ? <CheckCircle2 size={17} /> : <X size={17} />}<span className="flex-1">{msg.text}</span>
                {msg.kind === "err" && <button type="button" aria-label="Dismiss" onClick={() => setMsg(null)}><X size={15} /></button>}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
