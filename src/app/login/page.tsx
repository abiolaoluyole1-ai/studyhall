import { BarChart3, CheckCircle2, ClipboardCheck, Sparkles } from "lucide-react";
import { redirect } from "next/navigation";
import { getTeacher, safeNext } from "@/lib/auth";
import LoginForm from "./LoginForm";

export const metadata = { title: "Teacher sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string; mode?: string; demo?: string }> }) {
  const { next, error, mode, demo } = await searchParams;
  if (await getTeacher()) redirect(safeNext(next));
  return (
    <section className="glow-hero min-h-[85vh]">
      <div className="mx-auto max-w-6xl px-5 py-10 sm:py-16 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <div className="hidden lg:block rise">
          <p className="eyebrow">For teachers & tutors</p>
          <h1 className="h-display text-5xl mt-3">Turn your lesson notes into quizzes in minutes.</h1>
          <ul className="mt-8 space-y-5">
            {[
              [Sparkles, "AI drafts, you approve", "Upload a lesson and get a quiz, flashcards and a summary to edit."],
              [ClipboardCheck, "Students join with a code", "No sign-up for students. Share a link on WhatsApp and they're in."],
              [BarChart3, "See who needs help", "Live scores, most-missed questions and topics to re-teach."],
            ].map(([Icon, t, b]) => {
              const I = Icon as typeof Sparkles;
              return (
                <li key={t as string} className="flex gap-4">
                  <span className="grid place-items-center shrink-0 w-12 h-12 rounded-2xl bg-white shadow-soft text-brand-500"><I size={21} /></span>
                  <div><p className="font-bold">{t as string}</p><p className="text-muted text-sm mt-0.5">{b as string}</p></div>
                </li>
              );
            })}
          </ul>
          <p className="mt-8 text-sm text-muted inline-flex items-center gap-2"><CheckCircle2 size={16} className="text-ok" /> Free · no card needed</p>
        </div>
        <div className="w-full max-w-md mx-auto lg:ml-auto">
          <LoginForm next={safeNext(next)} initialError={error ?? null} initialMode={mode === "signup" ? "signup" : "signin"} autoDemo={demo === "1"} />
        </div>
      </div>
    </section>
  );
}
