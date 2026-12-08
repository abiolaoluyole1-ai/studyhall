"use client";

import { BookOpen, LayoutGrid, LogOut } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export default function UserMenu({ name, email }: { name: string | null; email: string | null }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const initials = (name || email || "?").split(/[\s@.]/).filter(Boolean).slice(0, 2).map((s) => s[0]?.toUpperCase()).join("");

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu" aria-label="Account menu"
        className="grid place-items-center w-10 h-10 rounded-full bg-gradient-to-br from-brand-400 to-navy text-white text-sm font-bold shadow-soft">
        {initials}
      </button>
      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-64 card-lg p-2 rise">
          <div className="px-3 py-2.5 border-b border-line mb-1">
            <p className="font-semibold truncate">{name || "Your account"}</p>
            <p className="text-xs text-muted truncate">{email}</p>
          </div>
          <Link role="menuitem" href="/app/school" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-brand-50"><LayoutGrid size={17} /> School &amp; staff</Link>
          <Link role="menuitem" href="/app/results/term" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-brand-50"><BookOpen size={17} /> Term settings</Link>
          <Link role="menuitem" href="/app/lessons" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-brand-50"><BookOpen size={17} /> Lesson notes</Link>
          <form action="/auth/signout" method="post">
            <button role="menuitem" className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-crit hover:bg-crit-bg"><LogOut size={17} /> Sign out</button>
          </form>
        </div>
      )}
    </div>
  );
}
