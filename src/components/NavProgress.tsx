"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * Instant feedback on every tap: a bar across the top starts the moment a link is tapped
 * and finishes when the new page arrives. Also blocks the "tap again" pile-up by dimming the page.
 */
export default function NavProgress() {
  const path = usePathname();
  const search = useSearchParams();
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");
  const [width, setWidth] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const safety = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement).closest("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const href = a.getAttribute("href") || "";
      if (!href.startsWith("/") || href.startsWith("/api/") || href.startsWith("//")) return;
      const url = new URL(href, location.href);
      if (url.pathname === location.pathname && url.search === location.search) return;
      start();
    };
    const onSubmit = (e: SubmitEvent) => { const f = e.target as HTMLFormElement; if (f.method?.toLowerCase() === "post" && f.action && !f.action.includes("/api/")) start(); };
    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);
    window.addEventListener("sh:navstart", start as EventListener);
    return () => { document.removeEventListener("click", onClick, true); document.removeEventListener("submit", onSubmit, true); window.removeEventListener("sh:navstart", start as EventListener); };
  }, []);

  function start() {
    if (timer.current) clearInterval(timer.current);
    setState("loading");
    setWidth(12);
    timer.current = setInterval(() => setWidth((w) => (w < 85 ? w + (90 - w) * 0.08 : w)), 180);
    if (safety.current) clearTimeout(safety.current);
    safety.current = setTimeout(() => { if (timer.current) clearInterval(timer.current); setState("idle"); setWidth(0); }, 12000);
  }

  useEffect(() => {
    if (timer.current) clearInterval(timer.current);
    if (safety.current) clearTimeout(safety.current);
    setState((s) => (s === "loading" ? "done" : s));
    setWidth(100);
    const t = setTimeout(() => { setState("idle"); setWidth(0); }, 300);
    return () => clearTimeout(t);
  }, [path, search]);

  return (
    <>
      <div aria-hidden="true" className="fixed top-0 left-0 right-0 z-[200] h-[3px] pointer-events-none">
        <div className={`h-full bg-sun shadow-[0_0_10px_rgba(255,176,32,0.8)] transition-all ${state === "idle" ? "opacity-0 duration-0" : "opacity-100 duration-200"}`} style={{ width: `${width}%` }} />
      </div>
      {state === "loading" && <div aria-hidden="true" className="fixed inset-0 z-[150] cursor-wait" />}
      <span className="sr-only" aria-live="polite">{state === "loading" ? "Loading" : ""}</span>
    </>
  );
}
