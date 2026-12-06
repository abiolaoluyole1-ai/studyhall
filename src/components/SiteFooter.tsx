"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "./Logo";

const APP_ROUTES = ["/app", "/admin", "/me", "/q/"];

export default function SiteFooter() {
  const path = usePathname();
  if (APP_ROUTES.some((r) => path === r || path.startsWith(r.endsWith("/") ? r : `${r}/`))) return <div className="h-16" aria-hidden="true" />;
  return (
    <footer className="mt-24 border-t border-line bg-white">
      <div className="mx-auto max-w-6xl px-5 py-12 grid gap-8 md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-3 text-sm text-muted max-w-xs">Turn lesson notes into quizzes, flashcards and study guides, and see exactly where your class needs help.</p>
        </div>
        <div className="text-sm">
          <p className="font-bold mb-3">Product</p>
          <ul className="space-y-2 text-muted">
            <li><Link href="/login?mode=signup" className="hover:text-ink">For teachers</Link></li>
            <li><Link href="/join" className="hover:text-ink">Join a class</Link></li>
            <li><Link href="/login?demo=1" className="hover:text-ink">Try the demo</Link></li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="font-bold mb-3">Built by</p>
          <p className="text-muted">Abiola Oluyole · IBlox</p>
          <p className="text-muted mt-1">Next.js · Supabase · Vercel · Gemini</p>
        </div>
      </div>
      <div className="border-t border-line"><p className="mx-auto max-w-6xl px-5 py-5 text-xs text-muted">© 2026 Studyhall by IBlox. Free to use.</p></div>
    </footer>
  );
}
