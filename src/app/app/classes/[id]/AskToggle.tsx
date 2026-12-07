"use client";

import { BookOpenCheck } from "lucide-react";
import { useState } from "react";

/** Lets the teacher switch Ask the lesson on or off for a class (e.g. during a test). */
export default function AskToggle({ classId, initial }: { classId: string; initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [busy, setBusy] = useState(false);
  async function flip() {
    setBusy(true);
    const r = await fetch(`/api/classes/${classId}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ allow_ask: !on }) });
    if (r.ok) setOn(!on);
    setBusy(false);
  }
  return (
    <button type="button" role="switch" aria-checked={on} disabled={busy} onClick={flip} className="mt-3 w-full flex items-center gap-3 rounded-2xl bg-white/80 border border-line px-4 py-3 text-left">
      <BookOpenCheck size={18} className={on ? "text-brand-500" : "text-muted"} />
      <span className="flex-1 min-w-0"><span className="block text-sm font-bold">Ask the lesson</span><span className="block text-xs text-muted">{on ? "Students can ask questions about your notes" : "Off: turn it off during tests"}</span></span>
      <span className={`shrink-0 w-11 h-6 rounded-full p-0.5 transition-colors ${on ? "bg-brand-500" : "bg-line-2"}`}><span className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${on ? "translate-x-5" : ""}`} /></span>
    </button>
  );
}
