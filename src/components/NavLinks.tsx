"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function NavLinks({ isAdmin }: { isAdmin: boolean }) {
  const path = usePathname();
  const links = [
    { href: "/app", label: "Classes", exact: true },
    { href: "/app/lessons", label: "Lessons" },
    { href: "/app/quizzes", label: "Quizzes" },
    ...(isAdmin ? [{ href: "/admin", label: "Admin" }] : []),
  ];
  return (
    <nav className="hidden md:flex items-center gap-1 text-sm font-semibold mr-2" aria-label="Main">
      {links.map((l) => {
        const active = l.exact ? path === l.href || path.startsWith("/app/classes") : path === l.href || path.startsWith(`${l.href}/`);
        return (
          <Link key={l.href} href={l.href} aria-current={active ? "page" : undefined}
            className={`rounded-full px-3.5 py-2 transition-colors ${active ? "bg-brand-50 text-brand-600" : "text-ink-2 hover:bg-brand-50"}`}>
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
