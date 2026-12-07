"use client";

import { BarChart3, BookMarked, ClipboardCheck, FilePlus2, GraduationCap, Home, Monitor, Plus, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const CREATE = [
  { href: "/app/quizzes/new", label: "Set an exam", sub: "Upload, paste or type questions", Icon: FilePlus2 },
  { href: "/app/hall", label: "Start exam hall", sub: "Run a CBT exam on lab computers", Icon: Monitor },
  { href: "/app/results", label: "Enter scores", sub: "CA and exam scores, report cards", Icon: BookMarked },
  { href: "/app/classes?new=1", label: "New class", sub: "Then add your class list", Icon: GraduationCap },
];

/** Phone-only bottom navigation for teachers: four places + one "create" button. */
export default function TabBar() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    document.body.classList.add("has-tabbar");
    return () => document.body.classList.remove("has-tabbar");
  }, []);
  useEffect(() => setOpen(false), [path]);
  const left = [
    { href: "/app", label: "Home", Icon: Home, active: path === "/app" },
    { href: "/app/classes", label: "Classes", Icon: GraduationCap, active: path.startsWith("/app/classes") && !/\/(gradebook|reports|sheet)/.test(path) },
  ];
  const right = [
    { href: "/app/quizzes", label: "Exams", Icon: ClipboardCheck, active: path.startsWith("/app/quizzes") || path.startsWith("/app/hall") || path.startsWith("/app/lessons") },
    { href: "/app/results", label: "Results", Icon: BarChart3, active: path.startsWith("/app/results") || /\/app\/classes\/[^/]+\/(gradebook|reports|sheet)/.test(path) },
  ];
  const Tab = ({ t }: { t: (typeof left)[number] }) => (
    <Link href={t.href} aria-current={t.active ? "page" : undefined}
      className={`flex flex-col items-center gap-1 rounded-2xl py-1.5 text-[11px] font-semibold transition-colors ${t.active ? "text-sun" : "text-white/70"}`}>
      <t.Icon size={21} strokeWidth={2.2} aria-hidden="true" />{t.label}
    </Link>
  );
  return (
    <>
      {open && (
        <div className="md:hidden fixed inset-0 z-[55] bg-navy/40 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Create" className="absolute inset-x-4 rise" style={{ bottom: "calc(104px + env(safe-area-inset-bottom))" }}>
            <ul className="mx-auto max-w-md rounded-[28px] bg-white p-2 shadow-card">
              {CREATE.map(({ href, label, sub, Icon }) => (
                <li key={href}><Link href={href} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-2xl px-3 py-3 hover:bg-brand-50">
                  <span className="grid place-items-center w-11 h-11 rounded-2xl bg-brand-50 text-brand-500 shrink-0"><Icon size={20} /></span>
                  <span><span className="block font-bold">{label}</span><span className="block text-xs text-muted">{sub}</span></span>
                </Link></li>
              ))}
            </ul>
          </div>
        </div>
      )}
      <nav aria-label="App" className="md:hidden fixed inset-x-0 bottom-0 z-[56] px-4" style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}>
        <div className="mx-auto max-w-md grid grid-cols-5 items-center rounded-[28px] bg-navy px-2 py-2 shadow-[0_18px_40px_-12px_rgba(15,29,74,0.6)]">
          {left.map((t) => <Tab key={t.href} t={t} />)}
          <div className="grid place-items-center">
            <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? "Close" : "Create something new"}
              className="-mt-9 grid place-items-center w-16 h-16 rounded-full bg-sun text-navy border-[5px] border-bg shadow-glow active:scale-95 transition-transform">
              {open ? <X size={26} strokeWidth={2.6} /> : <Plus size={28} strokeWidth={2.6} />}
            </button>
          </div>
          {right.map((t) => <Tab key={t.href} t={t} />)}
        </div>
      </nav>
    </>
  );
}
