"use client";

import { AlertTriangle, CheckCircle2, ChevronDown, Clock, Download, Eye, FileText, Lightbulb, RotateCcw, Target, Users } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { QuizResults, StudentRow } from "@/lib/quizzes/results";
import { createClient } from "@/lib/supabase/client";

const mins = (s: number | null) => (s == null ? "–" : s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`);
const tone = (p: number | null) => (p == null ? "bg-line-2" : p >= 70 ? "bg-ok" : p >= 40 ? "bg-sun" : "bg-crit");
const initials = (n: string) => n.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

function Bar({ pct }: { pct: number | null }) {
  return <div className="h-2 rounded-full bg-brand-50 overflow-hidden"><div className={`h-full rounded-full ${tone(pct)} transition-all duration-700`} style={{ width: `${pct == null ? 0 : Math.max(3, pct)}%` }} /></div>;
}

function StudentItem({ s, data, fresh, onReset }: { s: StudentRow; data: QuizResults; fresh: boolean; onReset: (id: string) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const total = data.questions.length;
  return (
    <li className={`transition-colors duration-1000 ${fresh ? "bg-ok-bg" : ""}`}>
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="w-full flex items-center gap-3 px-4 sm:px-5 py-3.5 text-left">
        <span className={`relative grid place-items-center shrink-0 w-10 h-10 rounded-full text-xs font-extrabold ${s.status === "submitted" ? "bg-navy text-white" : s.status === "in_progress" ? "bg-brand-50 text-brand-600" : "bg-bg text-muted border border-line"}`}>
          {initials(s.name)}
          {s.status === "in_progress" && <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-brand-500 border-2 border-white beat" />}
        </span>
        <span className="flex-1 min-w-0">
          <span className="flex items-center gap-1.5 font-bold truncate">{s.name}{s.tabSwitches > 0 && <Eye size={14} className="text-[#b07800] shrink-0" aria-label={`Left the quiz ${s.tabSwitches} times`} />}</span>
          <span className="block text-xs text-muted">
            {s.status === "submitted" ? `${s.score}/${s.max} · ${mins(s.durationS)}` : s.status === "in_progress" ? `Answering · ${s.answered}/${total} done` : "Not started"}
          </span>
        </span>
        {s.status === "submitted" ? (
          <span className="w-20 shrink-0 text-right"><span className="text-lg font-extrabold tnum">{s.pct}%</span><Bar pct={s.pct} /></span>
        ) : s.status === "in_progress" ? (
          <span className="w-20 shrink-0"><div className="h-2 rounded-full bg-brand-50 overflow-hidden"><div className="h-full bg-brand-400 transition-all duration-700" style={{ width: `${(s.answered / Math.max(1, total)) * 100}%` }} /></div></span>
        ) : <span className="w-20 shrink-0 text-right text-xs text-muted">–</span>}
        <ChevronDown size={16} className={`text-muted shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="px-4 sm:px-5 pb-4 rise">
          <p className="text-xs text-muted">Student code <span className="font-mono font-bold text-ink">{s.code}</span>{s.attemptNo > 1 ? ` · attempt ${s.attemptNo}` : ""}{s.tabSwitches ? ` · left the quiz ${s.tabSwitches}×` : ""}</p>
          {s.status === "submitted" && (
            <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Question by question">
              {data.questions.map((q) => (
                <span key={q.id} title={`Q${q.n}: ${s.results[q.id] ? "correct" : "wrong"}`} className={`grid place-items-center w-8 h-8 rounded-lg text-[11px] font-extrabold tnum ${s.results[q.id] ? "bg-ok-bg text-ok" : "bg-crit-bg text-crit"}`}>{q.n}</span>
              ))}
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            {s.status === "submitted" && s.attemptId && <a href={`/api/attempts/${s.attemptId}/slip?tz=${encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone)}`} className="btn btn-soft btn-sm"><FileText size={14} /> Result slip</a>}
            {s.status !== "not_started" && (!confirm ? (
              <button onClick={() => setConfirm(true)} className="btn btn-ghost btn-sm"><RotateCcw size={14} /> Let them start again</button>
            ) : (
              <span className="flex items-center gap-2 rounded-2xl bg-crit-bg px-3 py-2 text-xs font-semibold text-crit">
                Delete {s.name.split(" ")[0]}&apos;s attempt?
                <button disabled={busy} onClick={async () => { setBusy(true); await onReset(s.id); setBusy(false); setConfirm(false); }} className="btn btn-danger btn-sm !min-h-0 !py-1">{busy ? "…" : "Yes"}</button>
                <button onClick={() => setConfirm(false)} className="underline">No</button>
              </span>
            ))}
          </div>
        </div>
      )}
    </li>
  );
}

export default function LiveResults({ initial }: { initial: QuizResults }) {
  const [data, setData] = useState(initial);
  const [live, setLive] = useState(false);
  const [tab, setTab] = useState<"students" | "questions" | "topics">("students");
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [err, setErr] = useState<string | null>(null);
  const prev = useRef(new Map(initial.students.map((s) => [s.id, s.submittedAt])));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const id = initial.quiz.id;

  const refetch = useCallback(async () => {
    try {
      const r = await fetch(`/api/quizzes/${id}/results`, { cache: "no-store" });
      if (!r.ok) return;
      const d: QuizResults = await r.json();
      const newly = d.students.filter((s) => s.submittedAt && prev.current.get(s.id) !== s.submittedAt).map((s) => s.id);
      prev.current = new Map(d.students.map((s) => [s.id, s.submittedAt]));
      setData(d);
      if (newly.length) {
        setFresh(new Set(newly));
        setTimeout(() => setFresh(new Set()), 4000);
      }
    } catch { /* offline: next poll will catch up */ }
  }, [id]);

  const soon = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(refetch, 500);
  }, [refetch]);

  useEffect(() => {
    const sb = createClient();
    const ch = sb.channel(`quiz-results-${id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "sh_attempts", filter: `quiz_id=eq.${id}` }, soon)
      .subscribe((status) => setLive(status === "SUBSCRIBED"));
    const poll = setInterval(refetch, 20000);
    const vis = () => { if (document.visibilityState === "visible") refetch(); };
    document.addEventListener("visibilitychange", vis);
    return () => { sb.removeChannel(ch); clearInterval(poll); document.removeEventListener("visibilitychange", vis); };
  }, [id, refetch, soon]);

  async function reset(studentId: string) {
    setErr(null);
    const r = await fetch(`/api/quizzes/${id}/reset`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ studentId }) });
    if (!r.ok) setErr((await r.json().catch(() => ({}))).error || "Couldn't reset.");
    await refetch();
  }

  const { stats } = data;
  const worstTopic = data.topics[0];
  const mostMissed = [...data.questions].filter((q) => q.pct !== null).sort((a, b) => a.pct! - b.pct!)[0];
  const R = 34, C = 2 * Math.PI * R;
  const doneFrac = stats.enrolled ? stats.submitted / stats.enrolled : 0;

  return (
    <div className="mx-auto max-w-6xl px-5 mt-6">
      <div className="flex items-center justify-between gap-3">
        <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${live ? "bg-ok-bg text-ok" : "bg-bg text-muted border border-line"}`} aria-live="polite">
          <span className={`w-2 h-2 rounded-full ${live ? "bg-ok beat" : "bg-muted"}`} /> {live ? "Live: updates as students submit" : "Connecting…"}
        </span>
        <a href={`/api/quizzes/${id}/export`} className="btn btn-ghost btn-sm"><Download size={14} /> CSV</a>
      </div>

      {/* headline numbers */}
      <section className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="card p-4 flex items-center gap-3 col-span-2 lg:col-span-1">
          <svg viewBox="0 0 80 80" className="w-16 h-16 -rotate-90 shrink-0" aria-hidden="true">
            <circle cx="40" cy="40" r={R} fill="none" stroke="var(--brand-50)" strokeWidth="9" />
            <circle cx="40" cy="40" r={R} fill="none" stroke="var(--brand-500)" strokeWidth="9" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - doneFrac)} className="transition-all duration-700" />
          </svg>
          <div><p className="text-2xl font-extrabold tnum">{stats.submitted}<span className="text-muted text-base">/{stats.enrolled}</span></p><p className="text-xs text-muted">submitted{stats.started > stats.submitted ? ` · ${stats.started - stats.submitted} answering now` : ""}</p></div>
        </div>
        <div className="card p-4"><p className="text-xs text-muted flex items-center gap-1.5"><Target size={13} /> Class average</p><p className="text-2xl font-extrabold tnum mt-1">{stats.avgPct ?? "–"}{stats.avgPct != null && "%"}</p><div className="mt-2"><Bar pct={stats.avgPct} /></div></div>
        <div className="card p-4"><p className="text-xs text-muted flex items-center gap-1.5"><Users size={13} /> Highest / lowest</p><p className="text-2xl font-extrabold tnum mt-1">{stats.high ?? "–"}<span className="text-muted text-base"> / {stats.low ?? "–"}</span></p><p className="text-xs text-muted mt-1">percent</p></div>
        <div className="card p-4 col-span-2 lg:col-span-1"><p className="text-xs text-muted flex items-center gap-1.5"><Clock size={13} /> Average time</p><p className="text-2xl font-extrabold tnum mt-1">{mins(stats.avgDurationS)}</p>{stats.flagged > 0 && <p className="text-xs text-[#9a6200] mt-1 font-semibold flex items-center gap-1"><Eye size={12} /> {stats.flagged} left the quiz screen</p>}</div>
      </section>

      {/* what to do next */}
      {stats.submitted > 0 && (worstTopic || mostMissed) && (
        <section className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
          {worstTopic && (
            <div className="rounded-[24px] bg-navy text-white p-5">
              <p className="text-xs font-bold text-sun flex items-center gap-1.5"><Lightbulb size={14} /> RE-TEACH FIRST</p>
              <p className="mt-2 text-xl font-extrabold tracking-tight">{worstTopic.topic}</p>
              <p className="text-sm text-white/70 mt-1">Only {worstTopic.pct}% of answers on this topic were right.{data.topics[1] && data.topics[1].pct < 60 ? ` Next weakest: ${data.topics[1].topic} (${data.topics[1].pct}%).` : ""}</p>
            </div>
          )}
          {mostMissed && (
            <div className="card p-5">
              <p className="text-xs font-bold text-crit flex items-center gap-1.5"><AlertTriangle size={14} /> MOST MISSED: QUESTION {mostMissed.n}</p>
              <p className="mt-2 font-semibold leading-snug line-clamp-2">{mostMissed.prompt}</p>
              <p className="text-sm text-muted mt-1.5">{100 - (mostMissed.pct ?? 0)}% got it wrong.{mostMissed.topWrong && mostMissed.topWrong.text !== "(left blank)" ? <> Most common wrong answer: <span className="font-semibold text-ink">&ldquo;{mostMissed.topWrong.text}&rdquo;</span>.</> : ""}</p>
            </div>
          )}
        </section>
      )}

      {err && <p role="alert" className="mt-4 rounded-xl bg-crit-bg text-crit text-sm font-medium px-3 py-2.5">{err}</p>}

      <div className="mt-6 grid grid-cols-3 gap-1 rounded-2xl bg-white border border-line p-1 max-w-md" role="tablist">
        {([["students", "Students"], ["questions", "Questions"], ["topics", "Topics"]] as const).map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-xl py-2 text-sm font-bold transition ${tab === k ? "bg-navy text-white" : "text-muted hover:text-ink"}`}>{label}</button>
        ))}
      </div>

      {tab === "students" && (
        !data.students.length ? (
          <div className="card-lg p-8 mt-4 text-center"><Users size={26} className="mx-auto text-brand-500" /><p className="font-bold mt-3">No students in this class yet</p><p className="text-sm text-muted mt-1">Share the class code from the class page. Students appear here as soon as they join.</p></div>
        ) : (
          <ul className="card mt-4 divide-y divide-line overflow-hidden">
            {data.students.map((s) => <StudentItem key={s.id} s={s} data={data} fresh={fresh.has(s.id)} onReset={reset} />)}
          </ul>
        )
      )}

      {tab === "questions" && (
        <ol className="mt-4 space-y-3">
          {data.questions.map((q) => (
            <li key={q.id} className="card p-5">
              <div className="flex items-start gap-3">
                <span className="grid place-items-center shrink-0 w-8 h-8 rounded-full bg-navy text-white text-xs font-bold tnum">{q.n}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold leading-snug">{q.prompt}</p>
                  <p className="text-xs text-muted mt-1">{q.concept} · Answer: <span className="font-semibold text-ok">{q.correctText}</span></p>
                </div>
                <span className="text-right shrink-0"><span className="block text-xl font-extrabold tnum">{q.pct ?? "–"}{q.pct != null && "%"}</span><span className="block text-[11px] text-muted">{q.right}/{q.answered} right</span></span>
              </div>
              <div className="mt-3"><Bar pct={q.pct} /></div>
              {q.topWrong && q.pct != null && q.pct < 100 && <p className="text-xs text-muted mt-2">Most common wrong answer: <span className="font-semibold text-crit">{q.topWrong.text}</span> ({q.topWrong.count})</p>}
            </li>
          ))}
        </ol>
      )}

      {tab === "topics" && (
        <section className="card-lg p-6 mt-4">
          {!data.topics.length ? <p className="text-sm text-muted">Topic results appear once students submit.</p> : (
            <ul className="space-y-4">
              {data.topics.map((t) => (
                <li key={t.topic}>
                  <div className="flex items-center justify-between text-sm"><span className="font-bold flex items-center gap-2">{t.pct < 50 ? <AlertTriangle size={14} className="text-crit" /> : t.pct >= 80 ? <CheckCircle2 size={14} className="text-ok" /> : null}{t.topic}</span><span className="tnum font-bold">{t.pct}%</span></div>
                  <div className="mt-1.5"><Bar pct={t.pct} /></div>
                  <p className="text-xs text-muted mt-1">{t.right} of {t.total} answers right</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
