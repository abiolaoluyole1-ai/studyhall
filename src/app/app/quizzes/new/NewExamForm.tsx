"use client";

import { ClipboardPaste, FileUp, PenLine, Sparkles, Upload } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";

type Mode = "file" | "paste" | "blank" | "lesson";
interface Props { classes: { id: string; name: string; subject: string | null }[]; lessons: { id: string; title: string; class_id: string | null }[]; initialClass: string; initialMode: Mode }

const MODES: { id: Mode; label: string; hint: string; Icon: typeof Upload }[] = [
  { id: "file", label: "Upload file", hint: "Word, Excel, CSV or PDF", Icon: FileUp },
  { id: "paste", label: "Paste", hint: "Copy from anywhere", Icon: ClipboardPaste },
  { id: "blank", label: "Type them", hint: "Write each question", Icon: PenLine },
  { id: "lesson", label: "AI from my notes", hint: "Questions drafted from your lesson notes", Icon: Sparkles },
];

export default function NewExamForm({ classes, lessons, initialClass, initialMode }: Props) {
  const router = useRouter();
  const uid = useId();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [title, setTitle] = useState("");
  const [classId, setClassId] = useState(initialClass || classes[0]?.id || "");
  const [subject, setSubject] = useState(classes.find((c) => c.id === (initialClass || classes[0]?.id))?.subject || "");
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [ai, setAi] = useState(true);
  const [lessonId, setLessonId] = useState("");
  const [count, setCount] = useState(20);
  const [busy, setBusy] = useState(false);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!busy) return;
    const t = setTimeout(() => setSlow(true), 8000);
    return () => { clearTimeout(t); setSlow(false); };
  }, [busy]);

  const classLessons = lessons.filter((l) => !classId || l.class_id === classId || !l.class_id);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (mode === "lesson") {
      if (!lessonId) return setError("Choose a lesson.");
      setBusy(true);
      const r = await fetch("/api/quizzes", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lessonId, count, types: ["mcq", "tf", "short"], difficulty: "mixed" }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setBusy(false); return setError(d.error || "Something went wrong."); }
      window.dispatchEvent(new Event("sh:navstart"));
      return router.push(`/app/quizzes/${d.id}?new=1`);
    }
    if (title.trim().length < 2) return setError("Give the exam a title, e.g. \"First Term Exam\".");
    if (mode === "file" && !file) return setError("Choose a file first.");
    if (mode === "paste" && text.trim().length < 10) return setError("Paste your questions first.");
    setBusy(true);
    const fd = new FormData();
    fd.set("title", title); fd.set("subject", subject); fd.set("classId", classId); fd.set("mode", mode); fd.set("ai", ai ? "1" : "0");
    if (file && mode === "file") fd.set("file", file);
    if (mode === "paste") fd.set("text", text);
    const r = await fetch("/api/exams", { method: "POST", body: fd });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setBusy(false); return setError(d.error || "Something went wrong. Try again."); }
    window.dispatchEvent(new Event("sh:navstart"));
    router.push(`/app/quizzes/${d.id}?imported=${d.count}${d.skipped?.length ? `&skipped=${d.skipped.join(",")}` : ""}${d.usedAI ? "&ai=1" : ""}`);
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="How do you want to add questions?">
        {MODES.map(({ id, label, hint, Icon }) => (
          <button key={id} type="button" role="radio" aria-checked={mode === id} onClick={() => { setMode(id); setError(null); }}
            className={`rounded-2xl border-2 p-4 text-left transition ${mode === id ? "border-brand-500 bg-brand-50" : "border-line bg-white hover:border-brand-200"}`}>
            <Icon size={20} className={mode === id ? "text-brand-500" : "text-muted"} />
            <span className="block font-bold mt-2 leading-tight">{label}</span>
            <span className="block text-xs text-muted mt-0.5">{hint}</span>
          </button>
        ))}
      </div>

      {mode === "lesson" ? (
        <div className="card-lg p-5 space-y-4">
          <Link href="/app/lessons/new" className="flex items-center gap-3 rounded-2xl border-2 border-dashed border-brand-200 px-4 py-3 hover:bg-brand-50"><Upload size={18} className="text-brand-500" /><span><span className="block font-bold text-sm">Upload new notes</span><span className="block text-xs text-muted">PDF, Word or text. When it&apos;s ready, tap Make an exam on it.</span></span></Link>
          {!lessons.length ? <p className="text-sm text-muted">No notes uploaded yet.</p> : (
            <>
              <div>
                <label htmlFor={`${uid}-l`} className="text-sm font-semibold">Or use notes you already uploaded</label>
                <select id={`${uid}-l`} value={lessonId} onChange={(e) => setLessonId(e.target.value)} className="input mt-1.5">
                  <option value="">Choose a lesson…</option>
                  {classLessons.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
                </select>
              </div>
              <div>
                <p className="text-sm font-semibold">Number of questions</p>
                <div className="mt-1.5 grid grid-cols-4 gap-2">{[10, 15, 20, 30].map((n) => <button key={n} type="button" data-active={count === n} onClick={() => setCount(n)} className="chip justify-center">{n}</button>)}</div>
              </div>
              <p className="text-xs text-muted">The AI writes questions only from that lesson. You check every one before students see it.</p>
            </>
          )}
        </div>
      ) : (
        <div className="card-lg p-5 space-y-4">
          <div>
            <label htmlFor={`${uid}-t`} className="text-sm font-semibold">Exam title</label>
            <input id={`${uid}-t`} value={title} onChange={(e) => setTitle(e.target.value)} className="input mt-1.5" placeholder="e.g. First Term Examination" maxLength={120} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor={`${uid}-c`} className="text-sm font-semibold">Class</label>
              <select id={`${uid}-c`} value={classId} onChange={(e) => { setClassId(e.target.value); const c = classes.find((x) => x.id === e.target.value); if (c?.subject && !subject) setSubject(c.subject); }} className="input mt-1.5">
                <option value="">Choose later</option>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor={`${uid}-s`} className="text-sm font-semibold">Subject</label>
              <input id={`${uid}-s`} value={subject} onChange={(e) => setSubject(e.target.value)} className="input mt-1.5" placeholder="e.g. Basic Science" maxLength={60} />
            </div>
          </div>

          {mode === "file" && (
            <div>
              <label htmlFor={`${uid}-f`} className={`flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center cursor-pointer ${file ? "border-ok bg-ok-bg" : "border-line-2 hover:border-brand-400 bg-bg"}`}>
                <Upload size={24} className={file ? "text-ok" : "text-brand-500"} />
                <span className="font-bold">{file ? file.name : "Tap to choose your question file"}</span>
                <span className="text-xs text-muted">{file ? `${(file.size / 1024).toFixed(0)} KB · tap to change` : "Word (.docx), Excel (.xlsx), CSV, PDF or .txt · up to 8 MB"}</span>
              </label>
              <input id={`${uid}-f`} type="file" accept=".docx,.xlsx,.csv,.pdf,.txt" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            </div>
          )}
          {mode === "paste" && (
            <div>
              <label htmlFor={`${uid}-p`} className="text-sm font-semibold">Your questions</label>
              <textarea id={`${uid}-p`} rows={10} value={text} onChange={(e) => setText(e.target.value)} className="input mt-1.5 font-mono !text-sm" placeholder={"1. What is the control centre of the cell?\nA. Ribosome\nB. Nucleus\nC. Vacuole\nD. Cell wall\nAnswer: B"} />
            </div>
          )}
          {(mode === "file" || mode === "paste") && (
            <>
              <details className="rounded-2xl bg-brand-50/60 px-4 py-3 text-sm">
                <summary className="font-bold cursor-pointer">How should my questions look?</summary>
                <div className="mt-2 space-y-2 text-ink-2">
                  <p>Number each question, put options on lines starting A. B. C. D., then a line <span className="font-mono font-bold">Answer: B</span>. For short answers, skip the options. For true/false, use options A. True B. False.</p>
                  <p>In Excel, use columns <span className="font-semibold">Question, A, B, C, D, Answer</span> (Explanation and Topic are optional).</p>
                  <p className="flex flex-wrap gap-3"><a href="/templates/studyhall-questions-template.csv" download className="font-bold text-brand-600 underline">Download Excel/CSV template</a><a href="/templates/studyhall-questions-example.txt" download className="font-bold text-brand-600 underline">Download Word-style example</a></p>
                </div>
              </details>
              <button type="button" role="switch" aria-checked={ai} onClick={() => setAi(!ai)} className="w-full flex items-start gap-3 text-left">
                <span className="flex-1"><span className="block text-sm font-semibold">Let AI read it if the format is messy</span><span className="block text-xs text-muted">Only used when we can&apos;t read the questions ourselves. It copies them out exactly; you check the answers.</span></span>
                <span className={`mt-0.5 shrink-0 w-11 h-6 rounded-full p-0.5 transition-colors ${ai ? "bg-brand-500" : "bg-line-2"}`}><span className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${ai ? "translate-x-5" : ""}`} /></span>
              </button>
            </>
          )}
          {mode === "blank" && <p className="text-sm text-muted">You&apos;ll go straight to the editor to type your questions.</p>}
        </div>
      )}

      {error && <p role="alert" className="rounded-xl bg-crit-bg text-crit text-sm font-medium px-3 py-2.5">{error}</p>}
      <button disabled={busy} className="btn btn-brand w-full !py-4 !text-base">
        {busy ? (slow ? "Still working… (the AI is reading your file)" : "Working…") : mode === "lesson" ? <><Sparkles size={17} /> Draft {count} questions</> : mode === "blank" ? "Create exam" : "Read my questions"}
      </button>
    </form>
  );
}
