"use client";

import { CheckCircle2, Plus, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

type Comp = { key: string; name: string; max: number };
type Band = { min: number; grade: string; remark: string };
type Cell = { score: number | null; source: string };
interface Props {
  classId: string; termId: string; subject: string | null; subjects: string[];
  components: Comp[]; grading: Band[];
  students: { id: string; name: string; code: string }[];
  initial: Record<string, Record<string, Cell>>;
  exams: { id: string; title: string; subject: string | null; attempts: number }[];
}

const gradeOf = (t: number, g: Band[]) => [...g].sort((a, b) => b.min - a.min).find((b) => t >= b.min)?.grade || "-";

export default function Gradebook({ classId, termId, subject, subjects, components, grading, students, initial, exams }: Props) {
  const router = useRouter();
  const [vals, setVals] = useState<Record<string, Record<string, string>>>(() => {
    const v: Record<string, Record<string, string>> = {};
    for (const s of students) { v[s.id] = {}; for (const c of components) { const x = initial[s.id]?.[c.key]?.score; v[s.id][c.key] = x === null || x === undefined ? "" : String(x); } }
    return v;
  });
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [newSub, setNewSub] = useState("");
  const [fill, setFill] = useState<string | null>(null);

  useEffect(() => { if (!msg?.ok) return; const t = setTimeout(() => setMsg(null), 3500); return () => clearTimeout(t); }, [msg]);
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const totals = useMemo(() => {
    const out: Record<string, number | null> = {};
    for (const s of students) {
      let any = false, t = 0;
      for (const c of components) { const v = vals[s.id]?.[c.key]; if (v !== "" && v !== undefined && !isNaN(Number(v))) { any = true; t += Number(v); } }
      out[s.id] = any ? Math.round(t * 10) / 10 : null;
    }
    return out;
  }, [vals, students, components]);

  const bad = (c: Comp, v: string) => v !== "" && (isNaN(Number(v)) || Number(v) < 0 || Number(v) > c.max);

  async function addSubject(e: React.FormEvent) {
    e.preventDefault();
    if (newSub.trim().length < 2) return;
    setBusy("subject");
    const r = await fetch(`/api/classes/${classId}/subjects`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ subject: newSub }) });
    setBusy(null);
    if (!r.ok) return setMsg({ ok: false, text: (await r.json().catch(() => ({}))).error || "Couldn't add." });
    const first = newSub.split(",")[0].trim();
    setNewSub("");
    router.push(`/app/classes/${classId}/gradebook?subject=${encodeURIComponent(first)}`);
    router.refresh();
  }

  async function save() {
    if (!subject) return;
    for (const s of students) for (const c of components) if (bad(c, vals[s.id][c.key])) return setMsg({ ok: false, text: `${s.name}: ${c.name} must be between 0 and ${c.max}.` });
    setBusy("save");
    const rows = students.flatMap((s) => components.map((c) => ({ studentId: s.id, component: c.key, score: vals[s.id][c.key] === "" ? null : Number(vals[s.id][c.key]) })));
    const r = await fetch(`/api/classes/${classId}/scores`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ termId, subject, rows }) });
    setBusy(null);
    if (!r.ok) return setMsg({ ok: false, text: (await r.json().catch(() => ({}))).error || "Couldn't save." });
    setDirty(false);
    setMsg({ ok: true, text: "Scores saved" });
    router.refresh();
  }

  async function fillFrom(component: string, quizId: string) {
    if (!subject) return;
    if (dirty) await save();
    setBusy("fill");
    const r = await fetch(`/api/classes/${classId}/scores/from-exam`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ termId, subject, component, quizId }) });
    const d = await r.json().catch(() => ({}));
    setBusy(null);
    setFill(null);
    if (!r.ok) return setMsg({ ok: false, text: d.error || "Couldn't fill." });
    setMsg({ ok: true, text: `Filled ${d.filled} scores from "${d.title}"` });
    router.refresh();
    setTimeout(() => window.location.reload(), 400);
  }

  return (
    <div className="mx-auto max-w-6xl px-5 mt-6">
      <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1" role="tablist" aria-label="Subjects">
        {subjects.map((s) => (
          <Link key={s} href={`/app/classes/${classId}/gradebook?subject=${encodeURIComponent(s)}`} role="tab" aria-selected={s === subject} data-active={s === subject} className="chip whitespace-nowrap">{s}</Link>
        ))}
        <form onSubmit={addSubject} className="flex items-center gap-1.5 shrink-0">
          <label htmlFor="new-sub" className="sr-only">Add subject</label>
          <input id="new-sub" value={newSub} onChange={(e) => setNewSub(e.target.value)} placeholder={subjects.length ? "Add subject" : "e.g. Mathematics, English, Basic Science"} className="input !py-2 !text-sm w-48 sm:w-64" />
          <button disabled={busy === "subject"} aria-label="Add subject" className="grid place-items-center w-9 h-9 rounded-full bg-navy text-white shrink-0"><Plus size={16} /></button>
        </form>
      </div>

      {!subject ? (
        <div className="card-lg p-8 mt-4 text-center"><p className="font-bold">Add the subjects this class offers</p><p className="text-sm text-muted mt-1">Type them above, separated by commas. Exams you set with a subject also show up here.</p></div>
      ) : !students.length ? (
        <div className="card-lg p-8 mt-4 text-center"><p className="font-bold">No students in this class yet</p><Link href={`/app/classes/${classId}`} className="btn btn-brand btn-sm mt-4">Add students</Link></div>
      ) : (
        <div className="card mt-3 overflow-x-auto">
          <table className="w-full text-sm border-collapse min-w-[520px]">
            <thead>
              <tr className="bg-navy text-white">
                <th className="sticky left-0 z-10 bg-navy text-left px-4 py-3 font-bold">Student</th>
                {components.map((c) => (
                  <th key={c.key} className="px-2 py-2 font-bold text-center relative">
                    <span className="block">{c.name}</span><span className="block text-[11px] text-white/60 font-semibold">/ {c.max}</span>
                    <button onClick={() => setFill(fill === c.key ? null : c.key)} className="mt-1 inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/20 px-2 py-0.5 text-[11px] font-bold"><Sparkles size={11} /> From exam</button>
                    {fill === c.key && (
                      <div className="absolute z-20 left-1/2 -translate-x-1/2 top-full mt-1 w-64 rounded-2xl bg-white text-ink shadow-card p-2 text-left">
                        <div className="flex items-center justify-between px-2 py-1"><p className="text-xs font-bold text-muted">Fill {c.name} from:</p><button onClick={() => setFill(null)} aria-label="Close"><X size={14} /></button></div>
                        {!exams.length ? <p className="px-2 py-2 text-xs text-muted">No exams in this class yet.</p> : exams.map((e) => (
                          <button key={e.id} disabled={!!busy} onClick={() => fillFrom(c.key, e.id)} className="w-full text-left rounded-xl px-2 py-2 hover:bg-brand-50">
                            <span className="block text-sm font-bold truncate">{e.title}</span><span className="block text-[11px] text-muted">{e.subject || "No subject"} · {e.attempts} wrote it · scaled to {c.max}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </th>
                ))}
                <th className="px-3 py-3 font-bold text-center">Total<span className="block text-[11px] text-white/60">/ 100</span></th>
                <th className="px-3 py-3 font-bold text-center">Grade</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s, i) => (
                <tr key={s.id} className={i % 2 ? "bg-brand-50/40" : "bg-white"}>
                  <td className={`sticky left-0 z-10 px-4 py-2 ${i % 2 ? "bg-[#f6f8ff]" : "bg-white"}`}><span className="block font-bold whitespace-nowrap">{s.name}</span><span className="block text-[11px] text-muted font-mono">{s.code}</span></td>
                  {components.map((c) => {
                    const v = vals[s.id][c.key];
                    const fromExam = initial[s.id]?.[c.key]?.source === "exam" && String(initial[s.id]?.[c.key]?.score) === v;
                    return (
                      <td key={c.key} className="px-1.5 py-1.5 text-center">
                        <input aria-label={`${s.name} ${c.name}`} inputMode="decimal" value={v} onChange={(e) => { const nv = e.target.value.replace(/[^0-9.]/g, "").slice(0, 5); setVals((x) => ({ ...x, [s.id]: { ...x[s.id], [c.key]: nv } })); setDirty(true); }}
                          className={`w-16 rounded-xl border-2 px-2 py-1.5 text-center font-bold tnum outline-none focus:border-brand-500 ${bad(c, v) ? "border-crit bg-crit-bg" : fromExam ? "border-ok/40 bg-ok-bg" : "border-line bg-white"}`} />
                      </td>
                    );
                  })}
                  <td className="px-3 py-2 text-center font-extrabold tnum">{totals[s.id] ?? "–"}</td>
                  <td className="px-3 py-2 text-center font-extrabold">{totals[s.id] === null ? "–" : gradeOf(totals[s.id]!, grading)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {subject && students.length > 0 && <p className="text-xs text-muted mt-2">Green boxes came from a Studyhall exam. You can still change any score by hand.</p>}

      {(dirty || msg) && (
        <div className="fixed inset-x-0 z-[60] px-4 bottom-[calc(96px+env(safe-area-inset-bottom))] md:bottom-6 pointer-events-none">
          <div className="mx-auto max-w-md pointer-events-auto rise" role="status" aria-live="polite">
            {dirty ? (
              <div className="flex items-center gap-3 rounded-full bg-navy text-white pl-5 pr-2 py-2 shadow-card">
                <span className="flex-1 text-sm font-semibold">{msg && !msg.ok ? <span className="text-[#ffb4b4]">{msg.text}</span> : "Unsaved scores"}</span>
                <button onClick={save} disabled={!!busy} className="btn btn-sm !bg-sun !text-navy">{busy === "save" ? "Saving…" : "Save"}</button>
              </div>
            ) : msg && (
              <div className={`flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-white ${msg.ok ? "bg-ok" : "bg-crit"}`}>{msg.ok ? <CheckCircle2 size={17} /> : <X size={17} />}{msg.text}</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
