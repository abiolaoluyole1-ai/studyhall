"use client";

import { BookOpen, ClipboardCheck, LayoutGrid, Plus, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Phone-only bottom navigation for teachers. */
export default function TabBar({ isAdmin }: { isAdmin: boolean }) {
  const path = usePathname();
  useEffect(() => {
    document.body.classList.add("has-tabbar");
    return () => document.body.classList.remove("has-tabbar");
  }, []);
  const left = [
    { href: "/app", label: "Classes", Icon: LayoutGrid, active: path === "/app" || path.startsWith("/app/classes") },
    { href: "/app/lessons", label: "Lessons", Icon: BookOpen, active: path.startsWith("/app/lessons") },
  ];
  const right = [
    { href: "/app/quizzes", label: "Quizzes", Icon: ClipboardCheck, active: path.startsWith("/app/quizzes") },
    ...(isAdmin ? [{ href: "/admin", label: "Admin", Icon: ShieldCheck, active: path.startsWith("/admin") }] : []),
  ];
  const Tab = ({ t }: { t: (typeof left)[number] }) => (
    <Link href={t.href} aria-current={t.active ? "page" : undefined}
      className={`flex flex-col items-center gap-1 rounded-2xl py-1.5 text-[11px] font-semibold transition-colors ${t.active ? "text-sun" : "text-white/70"}`}>
      <t.Icon size={21} strokeWidth={2.2} aria-hidden="true" />{t.label}
    </Link>
  );
  return (
    <nav aria-label="App" className="md:hidden fixed inset-x-0 bottom-0 z-50 px-4" style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}>
      <div className={`mx-auto max-w-md grid ${right.length === 2 ? "grid-cols-5" : "grid-cols-4"} items-center rounded-[28px] bg-navy px-2 py-2 shadow-[0_18px_40px_-12px_rgba(15,29,74,0.6)]`}>
        {left.map((t) => <Tab key={t.href} t={t} />)}
        <div className="grid place-items-center">
          <Link href="/app/lessons/new" aria-label="Add a lesson"
            className="-mt-9 grid place-items-center w-16 h-16 rounded-full bg-sun text-navy border-[5px] border-bg shadow-glow active:scale-95 transition-transform">
            <Plus size={28} strokeWidth={2.6} />
          </Link>
        </div>
        {right.map((t) => <Tab key={t.href} t={t} />)}
      </div>
    </nav>
  );
}
