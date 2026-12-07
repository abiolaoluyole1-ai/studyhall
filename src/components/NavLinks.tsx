"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function NavLinks() {
  const path = usePathname();
  const links = [
    { href: "/app", label: "Home", active: path === "/app" },
    { href: "/app/classes", label: "Classes", active: path.startsWith("/app/classes") },
    { href: "/app/quizzes", label: "Exams", active: path.startsWith("/app/quizzes") },
    { href: "/app/lessons", label: "Lessons", active: path.startsWith("/app/lessons") },
    { href: "/app/hall", label: "Exam hall", active: path.startsWith("/app/hall") },
  ];
  return (
    <nav className="hidden md:flex items-center gap-1 text-sm font-semibold mr-2" aria-label="Main">
      {links.map((l) => (
        <Link key={l.href} href={l.href} aria-current={l.active ? "page" : undefined}
          className={`rounded-full px-3.5 py-2 transition-colors ${l.active ? "bg-brand-50 text-brand-600" : "text-ink-2 hover:bg-brand-50"}`}>
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
