import {
  ArrowRight, BarChart3, BookOpen, Brain, CheckCircle2, ClipboardCheck, FileText, KeyRound, Layers, MessageCircleQuestion, PlayCircle, ShieldCheck, Sparkles, Timer, Users,
} from "lucide-react";
import Link from "next/link";

const features = [
  { Icon: Sparkles, title: "AI drafts, you approve", body: "Upload a lesson and get a quiz, flashcards and a summary in a minute. Edit anything before students see it." },
  { Icon: KeyRound, title: "Join with a code", body: "Students type a class code and their name. No accounts or passwords, and it works on any phone." },
  { Icon: BarChart3, title: "Live results", body: "Scores appear as students finish, with the questions most of the class got wrong." },
  { Icon: MessageCircleQuestion, title: "Ask the lesson", body: "Students ask questions and get answers only from your notes, with the page number." },
  { Icon: Layers, title: "Smart flashcards", body: "Spaced repetition brings each card back just before a student would forget it." },
  { Icon: Timer, title: "Fair quizzes", body: "Timers, shuffled questions, one attempt and a warning when a student leaves the page." },
];

export default function Home() {
  return (
    <>
      <section className="relative overflow-hidden glow-hero">
        <div className="absolute inset-0 dot-grid opacity-40 [mask-image:radial-gradient(70%_60%_at_50%_30%,black,transparent)] pointer-events-none" />
        <div className="relative mx-auto max-w-6xl px-5 pt-12 pb-16 sm:pt-20 lg:pb-24 grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-14 items-center">
          <div className="rise min-w-0">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/80 border border-brand-100 px-3 py-1.5 text-xs font-bold text-navy shadow-soft">
              <span className="w-2 h-2 rounded-full bg-sun" /> For teachers, tutors & schools · free
            </span>
            <h1 className="h-display mt-6 text-[2.5rem] sm:text-6xl lg:text-[4.1rem] text-ink">
              Turn your lesson notes into quizzes <span className="text-brand-500">in minutes.</span>
            </h1>
            <p className="mt-5 text-lg text-muted max-w-xl leading-relaxed">
              Upload your notes. Studyhall drafts quizzes, flashcards and summaries you approve. Students join with a code, and you see exactly who needs help.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <Link href="/login?mode=signup" className="btn btn-primary !py-3.5 !px-6">Start free as a teacher <ArrowRight size={18} /></Link>
              <Link href="/login?demo=1" className="btn btn-ghost !py-3.5 !px-6"><PlayCircle size={18} /> Try the demo classroom</Link>
            </div>
            <p className="mt-5 text-sm text-muted">Are you a student? <Link href="/join" className="font-bold text-brand-600 hover:underline">Join your class with a code</Link></p>
          </div>

          <div className="relative h-[500px] hidden lg:block" aria-hidden="true">
            <div className="absolute left-0 top-8 w-[290px] card-lg p-5 float-a">
              <div className="flex items-center gap-2 text-xs font-bold text-brand-600"><Sparkles size={15} /> AI draft · needs your approval</div>
              <p className="mt-3 text-sm font-bold">Which organelle releases energy from food?</p>
              <ul className="mt-3 space-y-2 text-sm">
                {["Nucleus", "Mitochondrion", "Ribosome", "Cell wall"].map((o, i) => (
                  <li key={o} className={`rounded-xl px-3 py-2 border ${i === 1 ? "border-ok bg-ok-bg font-semibold" : "border-line"}`}>{o}</li>
                ))}
              </ul>
              <p className="mt-3 text-[11px] text-muted inline-flex items-center gap-1"><FileText size={12} /> From your notes, page 3</p>
            </div>
            <div className="absolute right-0 top-0 w-[250px] rounded-[24px] glow-dark text-white p-5 shadow-glow float-b z-10">
              <p className="text-xs font-bold text-sun inline-flex items-center gap-1.5"><BarChart3 size={14} /> Live results</p>
              <p className="mt-2 text-3xl font-extrabold tnum">18/24</p>
              <p className="text-xs text-white/70">students finished · class average 72%</p>
              <div className="mt-3 space-y-1.5">
                {[["Ada O.", 90], ["Tunde B.", 80], ["Chioma E.", 65]].map(([n, s]) => (
                  <div key={n as string} className="flex items-center gap-2 text-xs"><span className="w-16 truncate">{n}</span><span className="flex-1 h-1.5 rounded-full bg-white/15"><span className="block h-full rounded-full bg-sun" style={{ width: `${s}%` }} /></span><span className="tnum w-8 text-right">{s}%</span></div>
                ))}
              </div>
            </div>
            <div className="absolute right-4 top-[245px] w-[240px] card-lg p-4 float-c z-10">
              <p className="text-xs font-bold text-crit">Most missed</p>
              <p className="mt-1 text-sm font-bold">Diffusion vs osmosis</p>
              <p className="text-xs text-muted">14 of 18 students got this wrong. Re-teach it tomorrow.</p>
            </div>
            <div className="absolute left-10 bottom-0 w-[280px] card-lg p-4 flex items-center gap-3 float-b z-20">
              <span className="grid place-items-center w-11 h-11 rounded-2xl bg-sun-bg text-[#9a6200]"><KeyRound size={20} /></span>
              <div><p className="text-sm font-bold">Class code BIO-4K7P</p><p className="text-xs text-muted">Shared on WhatsApp · 24 joined</p></div>
            </div>
          </div>
        </div>
      </section>

      <section id="how" className="mx-auto max-w-6xl px-5 pt-20 scroll-mt-20">
        <p className="eyebrow">How it works</p>
        <h2 className="h-section text-4xl sm:text-5xl mt-3 max-w-2xl">From lesson notes to class insights in three steps</h2>
        <ol className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            [BookOpen, "Upload your lesson", "A PDF, Word file or pasted notes. Studyhall reads it and pulls out the key ideas."],
            [ClipboardCheck, "Approve the quiz", "Edit the AI's questions, set a timer and due date, then publish to your class."],
            [Users, "Share the code", "Students join with a code, take the quiz on their phones, and you watch results come in."],
          ].map(([Icon, title, body], i) => {
            const I = Icon as typeof BookOpen;
            return (
              <li key={title as string} className="card p-7 relative">
                <span className="absolute top-6 right-6 text-5xl font-extrabold text-brand-50 tnum select-none">0{i + 1}</span>
                <span className="grid place-items-center w-12 h-12 rounded-2xl bg-brand-50 text-brand-500"><I size={22} /></span>
                <p className="mt-5 text-lg font-bold">{title as string}</p>
                <p className="mt-2 text-muted leading-relaxed">{body as string}</p>
              </li>
            );
          })}
        </ol>
      </section>

      <section id="features" className="mx-auto max-w-6xl px-5 pt-24 scroll-mt-20">
        <p className="eyebrow">Everything a class needs</p>
        <h2 className="h-section text-4xl sm:text-5xl mt-3 max-w-xl">AI that stays on your syllabus</h2>
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map(({ Icon, title, body }) => (
            <div key={title} className="card p-7 group hover:shadow-card hover:-translate-y-0.5 transition">
              <span className="grid place-items-center w-12 h-12 rounded-2xl bg-brand-50 text-brand-500 group-hover:bg-brand-500 group-hover:text-white transition-colors"><Icon size={22} /></span>
              <p className="mt-5 text-lg font-bold">{title}</p>
              <p className="mt-2 text-muted leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pt-24">
        <div className="rounded-[32px] glow-dark text-white p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center overflow-hidden">
          <div>
            <p className="eyebrow text-sun">For students</p>
            <h2 className="h-section text-4xl sm:text-5xl mt-3">Your own study space, no sign-up</h2>
            <ul className="mt-7 space-y-3">
              {["Take quizzes and see corrections with explanations", "Download your result slip as a PDF", "Revise with flashcards and ask questions about the lesson", "See your weak topics and keep a study streak"].map((t) => (
                <li key={t} className="flex gap-3"><CheckCircle2 size={20} className="text-sun shrink-0 mt-0.5" /><span className="text-white/85">{t}</span></li>
              ))}
            </ul>
            <Link href="/join" className="btn mt-8 bg-sun text-navy hover:brightness-95">Join your class <ArrowRight size={18} /></Link>
          </div>
          <div className="rounded-[24px] bg-white text-ink p-6 shadow-glow" aria-hidden="true">
            <div className="flex items-center justify-between"><p className="font-bold">Cell Biology quiz</p><span className="badge badge-ok">Submitted</span></div>
            <p className="mt-4 text-5xl font-extrabold tnum">85%</p>
            <p className="text-sm text-muted">17 of 20 correct · 12 min</p>
            <div className="mt-4 rounded-2xl bg-sun-bg p-3 text-sm"><span className="font-bold">Revise next:</span> osmosis, cell membrane</div>
            <div className="mt-3 rounded-2xl bg-brand-50 p-3 text-sm inline-flex items-center gap-2 w-full"><Brain size={16} className="text-brand-500" /> 8 flashcards due today</div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 pt-24 text-center">
        <span className="inline-grid place-items-center w-14 h-14 rounded-2xl bg-brand-50 text-brand-500"><ShieldCheck size={26} /></span>
        <h2 className="h-section text-4xl sm:text-5xl mt-5">Spend less time marking, more time teaching</h2>
        <p className="mt-3 text-muted">Free for teachers. Set up your first class in under a minute.</p>
        <div className="mt-8 flex flex-col sm:flex-row justify-center gap-3">
          <Link href="/login?mode=signup" className="btn btn-primary !py-3.5 !px-6">Start free <ArrowRight size={18} /></Link>
          <Link href="/login?demo=1" className="btn btn-ghost !py-3.5 !px-6"><PlayCircle size={18} /> Try the demo</Link>
        </div>
      </section>
    </>
  );
}
