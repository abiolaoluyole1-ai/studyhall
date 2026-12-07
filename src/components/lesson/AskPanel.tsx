"use client";

import { ArrowUp, BookOpenCheck, FileText, Lock, SearchX, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type Source = { lessonId: string; title: string; page: number | null };
type Msg = { role: "student" | "notes"; text: string; covered?: boolean; sources?: Source[]; error?: boolean };

interface Props {
  classId?: string;
  lessonId?: string;
  suggestions: string[];
  scopeLabel: string; // e.g. "The Cell and Its Organelles" or "all JSS2 Basic Science lessons"
  disabled?: boolean;
  showLessonNames?: boolean;
}

export default function AskPanel({ classId, lessonId, suggestions, scopeLabel, disabled, showLessonNames }: Props) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [msgs, busy]);

  async function ask(text: string) {
    const question = text.trim();
    if (!question || busy) return;
    const history = msgs.filter((m) => !m.error).map((m) => ({ role: m.role, text: m.text }));
    setMsgs((m) => [...m, { role: "student", text: question }]);
    setQ("");
    if (box.current) box.current.style.height = "auto";
    setBusy(true);
    try {
      const r = await fetch("/api/ask", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ classId, lessonId, question, history }) });
      const d = await r.json().catch(() => ({}));
      setMsgs((m) => [...m, r.ok ? { role: "notes", text: d.answer, covered: d.covered, sources: d.sources } : { role: "notes", text: d.error || "Something went wrong. Try again.", error: true }]);
    } catch {
      setMsgs((m) => [...m, { role: "notes", text: "You seem to be offline. Check your connection and try again.", error: true }]);
    }
    setBusy(false);
  }

  if (disabled) {
    return (
      <div className="rounded-[24px] border border-dashed border-line-2 p-6 text-center">
        <Lock size={22} className="mx-auto text-muted" />
        <p className="font-bold mt-3">Ask the lesson is off</p>
        <p className="text-sm text-muted mt-1">Your teacher has turned it off for now, maybe during a test. Use the summary and flashcards to revise.</p>
      </div>
    );
  }

  return (
    <div className="rounded-[28px] bg-navy text-white overflow-hidden flex flex-col">
      <div className="px-5 pt-5 pb-4 border-b border-white/10">
        <p className="font-extrabold text-lg flex items-center gap-2"><BookOpenCheck size={20} className="text-sun" /> Ask the lesson</p>
        <p className="text-sm text-white/60 mt-0.5">Answers come only from your teacher&apos;s notes: {scopeLabel}.</p>
      </div>

      <div className="px-4 sm:px-5 py-4 space-y-3 min-h-[220px] max-h-[60vh] overflow-y-auto" aria-live="polite">
        {!msgs.length && (
          <div>
            <p className="text-sm text-white/70">Try asking:</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {suggestions.slice(0, 4).map((s) => (
                <button key={s} onClick={() => ask(s)} className="rounded-full bg-white/10 hover:bg-white/15 px-3.5 py-2 text-sm font-semibold text-left">{s}</button>
              ))}
            </div>
          </div>
        )}
        {msgs.map((m, i) => m.role === "student" ? (
          <div key={i} className="flex justify-end"><p className="max-w-[85%] rounded-[20px] rounded-br-md bg-sun text-navy px-4 py-2.5 text-[0.95rem] font-semibold">{m.text}</p></div>
        ) : (
          <div key={i} className={`max-w-[92%] rounded-[20px] rounded-bl-md px-4 py-3 ${m.error ? "bg-crit/25" : m.covered === false ? "bg-white/[0.07] border border-white/15" : "bg-white text-ink"}`}>
            {m.covered === false && !m.error && <p className="text-xs font-bold text-sun flex items-center gap-1.5 mb-1"><SearchX size={13} /> Not in your notes</p>}
            <div className="text-[0.95rem] leading-relaxed space-y-1.5">
              {m.text.split("\n").filter(Boolean).map((line, j) => /^[-•]\s/.test(line)
                ? <p key={j} className="flex gap-2"><span className="text-brand-500">•</span><span>{line.replace(/^[-•]\s/, "")}</span></p>
                : <p key={j}>{line}</p>)}
            </div>
            {!!m.sources?.length && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {m.sources.map((s) => (
                  <span key={`${s.lessonId}-${s.page}`} className="inline-flex items-center gap-1 rounded-full bg-brand-50 text-brand-600 px-2.5 py-1 text-xs font-bold">
                    <FileText size={12} /> {showLessonNames ? `${s.title}, ` : ""}page {s.page ?? "?"}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
        {busy && (
          <div className="inline-flex items-center gap-2 rounded-[20px] bg-white/[0.07] px-4 py-3 text-sm text-white/70">
            <Sparkles size={15} className="text-sun beat" /> Searching your notes…
          </div>
        )}
        <div ref={end} />
      </div>

      <form onSubmit={(e) => { e.preventDefault(); ask(q); }} className="p-3 border-t border-white/10 flex items-end gap-2">
        <label htmlFor={`ask-${lessonId || classId}`} className="sr-only">Your question</label>
        <textarea id={`ask-${lessonId || classId}`} ref={box} rows={1} value={q} maxLength={400} placeholder="Ask about this lesson…"
          onChange={(e) => { setQ(e.target.value); e.currentTarget.style.height = "auto"; e.currentTarget.style.height = `${Math.min(140, e.currentTarget.scrollHeight)}px`; }}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(q); } }}
          className="flex-1 resize-none rounded-2xl bg-white/10 px-4 py-3 text-[0.95rem] text-white placeholder:text-white/40 outline-none focus:ring-2 focus:ring-sun/60" />
        <button disabled={busy || q.trim().length < 3} aria-label="Ask" className="grid place-items-center shrink-0 w-12 h-12 rounded-2xl bg-sun text-navy disabled:opacity-40"><ArrowUp size={20} /></button>
      </form>
    </div>
  );
}
