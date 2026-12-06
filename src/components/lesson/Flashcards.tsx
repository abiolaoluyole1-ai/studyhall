"use client";

import { ChevronLeft, ChevronRight, RotateCw } from "lucide-react";
import { useState } from "react";

export default function Flashcards({ cards }: { cards: { id: string; front: string; back: string; source_page: number | null }[] }) {
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  if (!cards.length) return <p className="text-sm text-muted">No flashcards yet.</p>;
  const c = cards[i];
  const go = (d: number) => { setFlipped(false); setI((i + d + cards.length) % cards.length); };
  return (
    <div>
      <button onClick={() => setFlipped(!flipped)} aria-label={flipped ? "Show question" : "Show answer"}
        className={`w-full min-h-48 rounded-3xl p-6 text-center grid place-items-center transition-colors ${flipped ? "glow-dark text-white" : "bg-brand-50 border border-brand-100"}`}>
        <span>
          <span className={`block text-xs font-bold uppercase tracking-wider ${flipped ? "text-sun" : "text-brand-600"}`}>{flipped ? "Answer" : "Question"}</span>
          <span className="block mt-3 text-lg sm:text-xl font-bold leading-snug">{flipped ? c.back : c.front}</span>
          {flipped && c.source_page && <span className="block mt-3 text-xs text-white/70">From page {c.source_page}</span>}
        </span>
      </button>
      <div className="mt-3 flex items-center justify-between">
        <button onClick={() => go(-1)} className="btn btn-ghost btn-sm" aria-label="Previous card"><ChevronLeft size={16} /></button>
        <span className="text-sm font-semibold text-muted tnum">{i + 1} / {cards.length} · <button onClick={() => setFlipped(!flipped)} className="inline-flex items-center gap-1 text-brand-600"><RotateCw size={13} /> Flip</button></span>
        <button onClick={() => go(1)} className="btn btn-ghost btn-sm" aria-label="Next card"><ChevronRight size={16} /></button>
      </div>
    </div>
  );
}
