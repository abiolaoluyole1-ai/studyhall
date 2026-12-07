"use client";

import { Eye, EyeOff, Mail, PlayCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

// Public demo login so recruiters can explore without signing up (account is protected server-side).
const DEMO = { email: "teacher@studyhall.example", password: "StudyhallDemo2026" };

export default function LoginForm({ next, initialError, initialMode, autoDemo = false }: { next: string; initialError: string | null; initialMode: "signin" | "signup"; autoDemo?: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState<"google" | "email" | "demo" | null>(null);
  const [error, setError] = useState<string | null>(initialError);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const supabase = createClient();
  const callback = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  async function demo() {
    setError(null);
    setBusy("demo");
    const { error } = await supabase.auth.signInWithPassword(DEMO);
    if (error) { setError("The demo is unavailable right now. Please try again shortly."); setBusy(null); return; }
    router.replace("/app");
    router.refresh();
  }
  const auto = useRef(false);
  useEffect(() => {
    if (autoDemo && !auto.current) { auto.current = true; demo(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoDemo]);

  async function google() {
    setError(null);
    setBusy("google");
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: callback() } });
    if (error) { setError(error.message); setBusy(null); }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy("email");
    setError(null);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: callback() } });
        if (error) throw error;
        if (data.session) { router.replace(next); router.refresh(); }
        else setSentTo(email);
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.replace(next);
        router.refresh();
      }
    } catch (err) {
      const m = (err as Error).message;
      setError(/invalid login/i.test(m) ? "Wrong email or password." : /not confirmed/i.test(m) ? "Please confirm your email first. Check your inbox." : /rate limit/i.test(m) ? "Too many attempts. Please wait a minute and try again." : m);
    } finally {
      setBusy(null);
    }
  }

  if (sentTo) {
    return (
      <div className="card-lg p-8 text-center rise">
        <span className="inline-grid place-items-center w-14 h-14 rounded-2xl bg-brand-50 text-brand-600"><Mail size={26} /></span>
        <h2 className="text-2xl font-extrabold tracking-tight mt-5">Check your inbox</h2>
        <p className="mt-2 text-muted">We sent a confirmation link to <span className="font-semibold text-ink">{sentTo}</span>. Tap it to finish creating your account.</p>
        <p className="mt-4 text-xs text-muted">Not there? Check your spam folder.</p>
        <button onClick={() => { setSentTo(null); setMode("signin"); }} className="btn btn-ghost mt-6">Back to sign in</button>
      </div>
    );
  }

  return (
    <div className="card-lg p-6 sm:p-8 rise">
      <div className="grid grid-cols-2 gap-1 rounded-full bg-[#eef3f0] p-1" role="tablist" aria-label="Sign in or sign up">
        {(["signin", "signup"] as const).map((m) => (
          <button key={m} role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setError(null); }}
            className={`rounded-full py-2.5 text-sm font-bold transition ${mode === m ? "bg-white shadow-soft text-ink" : "text-muted"}`}>
            {m === "signin" ? "Sign in" : "Create account"}
          </button>
        ))}
      </div>
      <h1 className="text-2xl font-extrabold tracking-tight mt-6">{mode === "signin" ? "Welcome back, teacher" : "Create your free teacher account"}</h1>
      <p className="text-sm text-muted mt-1">{mode === "signin" ? "Sign in to your classes, lessons and results." : "Turn your lesson notes into quizzes and track your class."}</p>

      <button onClick={google} disabled={!!busy} className="btn btn-ghost w-full mt-6 !py-3.5">
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
        {busy === "google" ? "Opening Google…" : "Continue with Google"}
      </button>
      <div className="my-6 flex items-center gap-3 text-xs font-semibold text-muted"><span className="h-px flex-1 bg-line" />or with email<span className="h-px flex-1 bg-line" /></div>

      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="email" className="text-sm font-semibold">Email</label>
          <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" className="input mt-1.5" placeholder="you@example.com" />
        </div>
        <div>
          <label htmlFor="password" className="text-sm font-semibold">Password</label>
          <div className="relative mt-1.5">
            <input id="password" type={show ? "text" : "password"} required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === "signup" ? "new-password" : "current-password"} className="input pr-12" placeholder={mode === "signup" ? "At least 8 characters" : "Your password"} />
            <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-2 top-1/2 -translate-y-1/2 grid place-items-center w-9 h-9 rounded-full text-muted hover:bg-brand-50">
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>
        {error && <p role="alert" className="rounded-xl bg-crit-bg text-crit text-sm font-medium px-3 py-2.5">{error}</p>}
        <button disabled={!!busy} className="btn btn-primary w-full !py-3.5">
          {busy === "email" ? "Please wait…" : mode === "signup" ? "Create free account" : "Sign in"}
        </button>
      </form>

      <div className="mt-6 rounded-2xl bg-brand-50 border border-brand-100 p-4 flex items-center gap-3">
        <PlayCircle size={22} className="text-brand-600 shrink-0" />
        <p className="text-sm flex-1"><span className="font-bold">Just looking?</span> <span className="text-muted">Open the demo school: 24 students, 3 subjects and real results.</span></p>
        <button type="button" onClick={demo} disabled={!!busy} className="btn btn-brand btn-sm">{busy === "demo" ? "Opening…" : "Try demo"}</button>
      </div>
    </div>
  );
}
