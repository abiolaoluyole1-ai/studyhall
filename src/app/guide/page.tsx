import { ArrowRight, BarChart3, FilePlus2, GraduationCap, KeyRound, Monitor, PlayCircle, Printer, Smartphone } from "lucide-react";
import Link from "next/link";

const D = "A simple 5-step guide: add your class, set an exam, let students write it on CBT, see results and print report cards.";
export const metadata = { title: "How Studyhall works", description: D, alternates: { canonical: "/guide" }, openGraph: { title: "How Studyhall works", description: D, url: "/guide" } };

const teacher = [
  { Icon: GraduationCap, title: "Add your class", points: ["Tap Classes, then New class. Give it a name like \"JSS2 Gold\".", "Tap Add students and paste your class list, one name per line.", "Each student gets an exam number like K7P-Q2M. Tap Exam numbers to print them as slips."] },
  { Icon: FilePlus2, title: "Set an exam", points: ["Tap Exams, then Set an exam.", "Upload your questions from Word or Excel, paste them, or type them one by one. (Optional: let AI draft questions from your lesson notes.)", "Check the correct answers (they show in green), choose the class and time limit, then tap Publish."] },
  { Icon: Monitor, title: "Students write it", points: ["In the computer lab: tap Start the exam hall, pick the class and exam, and choose a 4-digit PIN. Students type their exam number and start.", "On phones: students open Studyhall, type their exam number, and the exam is waiting for them.", "Marking is instant. Leaving the exam screen is recorded."] },
  { Icon: BarChart3, title: "See the results", points: ["Open the exam and tap Results. You see the class average and every student's score, live.", "\"Re-teach first\" shows the topic most students got wrong.", "Students can download their own result slip as a PDF."] },
  { Icon: Printer, title: "Print report cards", points: ["Tap Results, pick the class, then Enter scores.", "Type CA scores from paper tests, or tap From exam to bring in scores from a Studyhall exam.", "Tap Report cards, add comments, then download one student or the whole class as PDF."] },
];

export default function Guide() {
  return (
    <div className="pb-16">
      <section className="glow-hero">
        <div className="mx-auto max-w-5xl px-5 pt-10 pb-10 lg:pt-16 lg:pb-14 rise">
          <p className="eyebrow">Guide</p>
          <h1 className="h-display text-4xl sm:text-6xl mt-3">How Studyhall <span className="hl">works</span></h1>
          <p className="mt-4 text-lg lg:text-xl text-ink-2 max-w-2xl leading-relaxed">Studyhall lets a school run its tests and exams on computers or phones. It marks them instantly, adds up CA and exam scores, and prints report cards.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/login?demo=1" className="btn btn-primary"><PlayCircle size={18} /> Try the demo school</Link>
            <a href="#students" className="btn btn-ghost">I&apos;m a student</a>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-5">
        <h2 className="h-section text-3xl lg:text-4xl mt-12">For teachers: 5 steps</h2>
        <ol className="mt-6 space-y-4">
          {teacher.map(({ Icon, title, points }, i) => (
            <li key={title} className="card-lg p-5 lg:p-7 grid grid-cols-[auto_1fr] gap-4 lg:gap-6">
              <span className="grid place-items-center w-12 h-12 lg:w-14 lg:h-14 rounded-xl bg-navy text-sun text-xl lg:text-2xl font-extrabold" style={{ fontFamily: "var(--font-display)" }}>{i + 1}</span>
              <div>
                <h3 className="text-xl lg:text-2xl font-extrabold flex items-center gap-2" style={{ fontFamily: "var(--font-display)" }}><Icon size={20} className="text-brand-500" /> {title}</h3>
                <ul className="mt-3 space-y-2">
                  {points.map((p) => <li key={p} className="flex gap-2.5 text-[1rem] lg:text-[1.05rem] text-ink-2 leading-relaxed"><span className="mt-2.5 w-1.5 h-1.5 rounded-full bg-crit shrink-0" />{p}</li>)}
                </ul>
              </div>
            </li>
          ))}
        </ol>

        <h2 id="students" className="h-section text-3xl lg:text-4xl mt-14 scroll-mt-24">For students</h2>
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="card-lg p-6">
            <KeyRound size={22} className="text-brand-500" />
            <h3 className="text-xl font-extrabold mt-3" style={{ fontFamily: "var(--font-display)" }}>With your exam number</h3>
            <p className="mt-2 text-ink-2 leading-relaxed">Your teacher gives you a slip with your exam number. Open Studyhall, tap <span className="font-bold">I have an exam number</span> on the front page, type it, and you&apos;ll see your exams and results.</p>
            <Link href="/me" className="btn btn-primary mt-5">Enter my exam number <ArrowRight size={17} /></Link>
          </div>
          <div className="card-lg p-6">
            <Smartphone size={22} className="text-brand-500" />
            <h3 className="text-xl font-extrabold mt-3" style={{ fontFamily: "var(--font-display)" }}>With a class code</h3>
            <p className="mt-2 text-ink-2 leading-relaxed">If your teacher shares a class code instead, tap <span className="font-bold">Join a class</span>, type the code and your name. You&apos;ll get your own exam number to keep.</p>
            <Link href="/join" className="btn btn-ghost mt-5">Join a class <ArrowRight size={17} /></Link>
          </div>
        </div>

        <h2 className="h-section text-3xl lg:text-4xl mt-14">Questions</h2>
        <div className="mt-6 card-lg divide-y divide-line">
          {[
            ["Does the AI mark the exams?", "No. Marking is done by the system against the answers you set. AI only helps draft questions if you ask it to, and you check every one."],
            ["Do we need a computer lab?", "No. Students can write on any phone with internet. If you have a lab, the exam hall mode turns each computer into an exam station."],
            ["What if the light goes off during an exam?", "Answers save as students go. They can continue on any device with their exam number, and the timer keeps counting."],
            ["Can several teachers use one school account?", "Yes. The principal invites teachers with a link from School & staff (tap your initials at the top)."],
          ].map(([q, a]) => (
            <details key={q} className="group p-5 lg:p-6">
              <summary className="cursor-pointer list-none flex items-center justify-between gap-3 text-lg font-extrabold">{q}<span className="text-2xl text-brand-500 group-open:rotate-45 transition-transform">+</span></summary>
              <p className="mt-3 text-ink-2 leading-relaxed">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </div>
  );
}
