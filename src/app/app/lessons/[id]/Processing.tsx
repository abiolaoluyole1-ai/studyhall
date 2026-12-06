"use client";

import { CheckCircle2, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const STEPS = ["Reading your lesson", "Splitting it into sections", "Building the search index", "Writing the summary and key terms", "Mapping the main ideas", "Making flashcards"];

export default function Processing({ id, createdAt }: { id: string; createdAt: string }) {
  const router = useRouter();
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const start = new Date(createdAt).getTime();
    const tick = setInterval(() => setElapsed(Date.now() - start), 500);
    const poll = setInterval(async () => {
      const r = await fetch(`/api/lessons/${id}`, { cache: "no-store" });
      if (r.ok && (await r.json()).status !== "processing") router.refresh();
    }, 2500);
    return () => { clearInterval(tick); clearInterval(poll); };
  }, [id, createdAt, router]);
  const step = Math.min(STEPS.length - 1, Math.floor(elapsed / 5000));
  return (
    <div className="card-lg p-7 max-w-lg mx-auto rise">
      <div className="flex items-center gap-3"><Loader2 className="animate-spin text-brand-500" /><p className="text-xl font-extrabold tracking-tight">Preparing your study pack…</p></div>
      <p className="text-sm text-muted mt-1">Usually 20–40 seconds. You can leave this page and come back.</p>
      <ol className="mt-6 space-y-3" aria-live="polite">
        {STEPS.map((s, i) => (
          <li key={s} className={`flex items-center gap-3 text-sm font-medium ${i > step ? "text-muted/50" : ""}`}>
            <span className={`grid place-items-center w-7 h-7 rounded-full text-xs font-bold ${i < step ? "bg-ok text-white" : i === step ? "bg-brand-50 text-brand-600 ring-2 ring-brand-400 animate-pulse" : "bg-[#eef1f7] text-muted"}`}>{i < step ? <CheckCircle2 size={15} /> : i + 1}</span>{s}
          </li>
        ))}
      </ol>
    </div>
  );
}
