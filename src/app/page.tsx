import {
  ArrowRight, BarChart3, Check, FileSpreadsheet, FileUp, GraduationCap, Lightbulb, MessageCircleQuestion, Monitor, PlayCircle, ShieldCheck, Smartphone, Sparkles, Timer, Users, X,
} from "lucide-react";
import Link from "next/link";

const steps = [
  { Icon: FileUp, title: "Set the exam", body: "Upload the questions you already have in Word or Excel, or let the AI draft them from your lesson notes. You check every answer." },
  { Icon: Monitor, title: "Students write it", body: "On the lab computers with their exam numbers, or on their own phones. Timed, shuffled, one attempt, and leaving the screen is recorded." },
  { Icon: BarChart3, title: "Results instantly", body: "Marked the moment they submit. Get the class result sheet with positions, PDF result slips, and the topics to re-teach." },
];

const compare = [
  ["Setting questions", "Type every question into the system", "Upload your Word/Excel file, or AI drafts from your notes"],
  ["Where students write", "Only in the computer lab", "Lab computers or any phone"],
  ["After the exam", "Scores for the report card", "Scores plus the exact topics the class didn't understand"],
  ["Between exams", "Nothing", "Students revise with AI that only uses your notes"],
];

const features = [
  { Icon: Monitor, title: "Exam hall mode", body: "Turn any lab computer into an exam station. Students log in with an exam number; a supervisor PIN locks it." },
  { Icon: FileUp, title: "Bring your own questions", body: "Word, Excel, CSV or PDF. Messy paper? The AI copies the questions out exactly, and you confirm the answers." },
  { Icon: FileSpreadsheet, title: "Result sheet & slips", body: "Every student × every subject with averages and positions. Download for Excel or print. PDF slips for each student." },
  { Icon: Lightbulb, title: "Know what to re-teach", body: "\"Only 33% got plant cells right.\" Most-missed questions and the wrong answers students picked." },
  { Icon: MessageCircleQuestion, title: "Ask the lesson", body: "Students ask questions and get answers only from your notes, with the page number. Switch it off during tests." },
  { Icon: Timer, title: "Fair, CBT-style exams", body: "Timer that submits itself, shuffled questions and options, one attempt, autosave if the light goes off." },
];

function DemoButtons({ dark = false }: { dark?: boolean }) {
  return (
    <div className="flex flex-col sm:flex-row gap-3">
      <Link href="/login?demo=1" className={`btn !py-3.5 !px-6 ${dark ? "!bg-sun !text-navy" : "btn-primary"}`}><PlayCircle size={18} /> Try as a teacher</Link>
      <form action="/api/demo/student" method="post" className="contents">
        <button className={`btn !py-3.5 !px-6 ${dark ? "!bg-white/10 !text-white !border-white/20" : "btn-ghost"}`}><GraduationCap size={18} /> Try as a student</button>
      </form>
    </div>
  );
}

export const metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <>
      <section className="relative overflow-hidden glow-hero">
        <div className="absolute inset-0 dot-grid opacity-40 [mask-image:radial-gradient(70%_60%_at_50%_30%,black,transparent)] pointer-events-none" />
        <div className="relative mx-auto max-w-6xl px-5 pt-12 pb-16 sm:pt-20 lg:pb-24 grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-14 items-center">
          <div className="rise min-w-0">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/80 border border-brand-100 px-3 py-1.5 text-xs font-bold text-navy shadow-soft">
              <span className="w-2 h-2 rounded-full bg-sun" /> CBT exams + AI revision for schools
            </span>
            <h1 className="h-display mt-6 text-[2.4rem] sm:text-6xl lg:text-[4rem] text-ink">
              Run your exams on CBT. <span className="text-brand-500">Know exactly what to re-teach.</span>
            </h1>
            <p className="mt-5 text-lg text-muted max-w-xl leading-relaxed">
              Upload the questions you already have, or let the AI build them from your lesson notes. Students write in the lab or on their phones, marking is instant, and you see which topics the class didn&apos;t get.
            </p>
            <div className="mt-8"><DemoButtons /></div>
            <p className="mt-5 text-sm text-muted">No sign-up needed for the demo. <Link href="/login?mode=signup" className="font-bold text-brand-600 hover:underline">Or start free for your school</Link></p>
          </div>

          <div className="relative h-[500px] hidden lg:block" aria-hidden="true">
            <div className="absolute left-0 top-6 w-[300px] rounded-[24px] bg-navy text-white p-5 shadow-glow float-a">
              <p className="text-[11px] font-extrabold text-sun tracking-wide">BASIC SCIENCE · JSS2 GOLD</p>
              <p className="mt-1 text-xl font-extrabold">First Term Examination</p>
              <p className="mt-4 text-xs text-white/60">Type your exam number</p>
              <div className="mt-1.5 rounded-2xl bg-white text-navy text-center text-2xl font-extrabold tracking-[0.2em] py-2.5">K7P-Q2M</div>
              <div className="mt-3 rounded-full bg-sun text-navy text-center text-sm font-bold py-2">Start my exam</div>
            </div>
            <div className="absolute right-0 top-0 w-[260px] card-lg p-5 float-b z-10">
              <p className="text-xs font-bold text-brand-600 inline-flex items-center gap-1.5"><BarChart3 size={14} /> Live results</p>
              <p className="mt-2 text-3xl font-extrabold tnum">21/24</p>
              <p className="text-xs text-muted">submitted · class average 70%</p>
              <div className="mt-3 space-y-1.5">
                {[["Aisha A.", 92], ["Favour U.", 83], ["David O.", 67]].map(([n, s]) => (
                  <div key={n as string} className="flex items-center gap-2 text-xs"><span className="w-16 truncate">{n}</span><span className="flex-1 h-1.5 rounded-full bg-brand-50"><span className="block h-full rounded-full bg-ok" style={{ width: `${s}%` }} /></span><span className="tnum font-bold">{s}%</span></div>
                ))}
              </div>
            </div>
            <div className="absolute right-6 top-[235px] w-[250px] rounded-[24px] glow-dark text-white p-4 float-c z-10">
              <p className="text-xs font-bold text-sun inline-flex items-center gap-1.5"><Lightbulb size={13} /> RE-TEACH FIRST</p>
              <p className="mt-1 text-lg font-extrabold">Plant cells</p>
              <p className="text-xs text-white/70">Only 33% of answers were right.</p>
            </div>
            <div className="absolute left-6 bottom-0 w-[300px] card-lg p-4 float-b z-20">
              <p className="text-xs font-bold text-muted inline-flex items-center gap-1.5"><FileSpreadsheet size={13} /> Result sheet</p>
              <table className="mt-2 w-full text-xs">
                <thead><tr className="text-muted"><th className="text-left font-semibold">Student</th><th>Sci</th><th>Maths</th><th>Eng</th><th>Pos</th></tr></thead>
                <tbody className="font-bold tnum text-center">
                  <tr><td className="text-left">Abubakar A.</td><td className="text-ok">92</td><td className="text-ok">90</td><td className="text-ok">80</td><td>1st</td></tr>
                  <tr><td className="text-left">Udo F.</td><td className="text-ok">83</td><td>70</td><td className="text-ok">80</td><td>2nd</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-white">
        <div className="mx-auto max-w-6xl px-5 py-5 flex flex-wrap justify-center gap-x-8 gap-y-2 text-sm font-semibold text-ink-2">
          <span className="inline-flex items-center gap-2"><Monitor size={16} className="text-brand-500" /> Lab computers</span>
          <span className="inline-flex items-center gap-2"><Smartphone size={16} className="text-brand-500" /> Any phone</span>
          <span className="inline-flex items-center gap-2"><ShieldCheck size={16} className="text-brand-500" /> Nothing to install</span>
          <span className="inline-flex items-center gap-2"><Sparkles size={16} className="text-brand-500" /> AI that stays on your syllabus</span>
        </div>
      </section>

      <section id="how" className="mx-auto max-w-6xl px-5 pt-20 scroll-mt-20">
        <p className="eyebrow">How it works</p>
        <h2 className="h-section text-4xl sm:text-5xl mt-3 max-w-2xl">From question paper to result sheet in one sitting</h2>
        <ol className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-5">
          {steps.map(({ Icon, title, body }, i) => (
            <li key={title} className="card p-7 relative">
              <span className="absolute top-6 right-6 text-5xl font-extrabold text-brand-50 tnum select-none">0{i + 1}</span>
              <span className="grid place-items-center w-12 h-12 rounded-2xl bg-brand-50 text-brand-500"><Icon size={22} /></span>
              <p className="mt-5 text-lg font-bold">{title}</p>
              <p className="mt-2 text-muted leading-relaxed">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-6xl px-5 pt-24">
        <p className="eyebrow">Why schools switch</p>
        <h2 className="h-section text-4xl sm:text-5xl mt-3 max-w-2xl">Other CBT software records scores. Studyhall improves them.</h2>
        <div className="mt-10 card overflow-hidden">
          <div className="grid grid-cols-[1fr_1fr_1.2fr] bg-navy text-white text-xs sm:text-sm font-bold">
            <span className="px-4 py-3" /><span className="px-4 py-3 text-white/70">Typical CBT software</span><span className="px-4 py-3 text-sun">Studyhall</span>
          </div>
          {compare.map(([k, them, us], i) => (
            <div key={k} className={`grid grid-cols-[1fr_1fr_1.2fr] text-xs sm:text-sm ${i % 2 ? "bg-brand-50/40" : "bg-white"}`}>
              <span className="px-4 py-4 font-bold">{k}</span>
              <span className="px-4 py-4 text-muted flex gap-2"><X size={15} className="text-crit shrink-0 mt-0.5" />{them}</span>
              <span className="px-4 py-4 font-semibold flex gap-2"><Check size={15} className="text-ok shrink-0 mt-0.5" />{us}</span>
            </div>
          ))}
        </div>
      </section>

      <section id="features" className="mx-auto max-w-6xl px-5 pt-24 scroll-mt-20">
        <p className="eyebrow">Built for Nigerian classrooms</p>
        <h2 className="h-section text-4xl sm:text-5xl mt-3 max-w-xl">Everything for term exams, tests and revision</h2>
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
            <h2 className="h-section text-4xl sm:text-5xl mt-3">Revise with your own teacher&apos;s notes</h2>
            <ul className="mt-7 space-y-3">
              {["See your corrections with explanations and page numbers", "Download your result slip as a PDF", "Ask questions about the lesson, answered only from your notes", "Flashcards and summaries for every lesson"].map((t) => (
                <li key={t} className="flex gap-3"><Check size={20} className="text-sun shrink-0 mt-0.5" /><span className="text-white/85">{t}</span></li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/join" className="btn !bg-sun !text-navy">Join your class <ArrowRight size={18} /></Link>
              <Link href="/me" className="btn !bg-white/10 !text-white !border-white/20">I have an exam number</Link>
            </div>
          </div>
          <div className="rounded-[24px] bg-white text-ink p-6 shadow-glow" aria-hidden="true">
            <div className="flex items-center justify-between"><p className="font-bold">Mathematics CA Test 1</p><span className="badge badge-ok">Submitted</span></div>
            <p className="mt-4 text-5xl font-extrabold tnum">80%</p>
            <p className="text-sm text-muted">8 of 10 correct · 9 min · 2nd in class</p>
            <div className="mt-4 rounded-2xl bg-sun-bg p-3 text-sm"><span className="font-bold">Revise next:</span> algebra, percentages</div>
            <div className="mt-3 rounded-2xl bg-brand-50 p-3 text-sm inline-flex items-center gap-2 w-full"><MessageCircleQuestion size={16} className="text-brand-500" /> &ldquo;What is an obtuse angle?&rdquo; · from page 2</div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 pt-24 pb-4 text-center">
        <span className="inline-grid place-items-center w-14 h-14 rounded-2xl bg-brand-50 text-brand-500"><Users size={26} /></span>
        <h2 className="h-section text-4xl sm:text-5xl mt-5">See it with a real class</h2>
        <p className="mt-3 text-muted">The demo school has 24 students, 3 subjects and real results. Explore it as the teacher or as a student.</p>
        <div className="mt-8 flex justify-center"><DemoButtons /></div>
      </section>
    </>
  );
}
