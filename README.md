# Studyhall

**CBT exams, gradebook and report cards for schools, with AI that stays on your syllabus.**

Live: https://iblox-studyhall.vercel.app · Try it with one tap as a teacher or a student (no sign-up).

Schools run term exams on CBT without a computer lab: students write on lab computers *or* their own phones, marking is instant, CA and exam scores add up automatically, and report cards come out as PDFs. Teachers also see exactly which topics the class didn't understand.

## What it does

**Set exams**
- Upload the questions you already have: Word, Excel, CSV, PDF or pasted text. Messy papers are read by AI that copies the questions out exactly; the teacher confirms the answers.
- Or upload lesson notes and let AI draft questions from them (grounded in the notes, with page references). The teacher reviews every question.
- Multiple choice, true/false and short answer. Timer, shuffled questions and options, one attempt, due dates.

**Run exams**
- **Exam hall (CBT lab mode):** the supervisor picks class → exam → 4-digit PIN; the computer then only shows the exam login. Students log in with an exam number, write, submit, and the station resets for the next student.
- **On phones:** students join with a class code (no accounts) or their exam number.
- Autosave (survives power cuts), server-enforced timer, tab-switch recording.

**Results**
- Instant marking in plain code (AI never marks). Short answers forgive capitals, punctuation and small typos.
- Live results via Supabase Realtime: submissions, class average, most-missed question with the most common wrong answer, topics to re-teach.
- Students get corrections with explanations and a PDF result slip.

**Gradebook & report cards**
- The school sets its split once (e.g. 1st CA 20 + 2nd CA 20 + Exam 60) and its grading scale.
- Scores come from Studyhall exams (scaled automatically) or are typed in for paper tests.
- Report cards with subject totals, grades, subject and class positions, class averages, teacher and principal comments, school logo and next-term date. One student or the whole class as a PDF. Broadsheet view.

**Schools**
- One school account with a principal/admin and many teachers (invite links via WhatsApp), roles, school details and logo.
- Students can revise with "Ask the lesson": answers only from the teacher's notes, with page numbers (teachers can switch it off during tests).

## Tech

- **Next.js 15** (App Router, Server Components, Route Handlers, `after()` background work), TypeScript, Tailwind CSS v4
- **Supabase:** Postgres with row-level security, Auth (email + Google), Storage, Realtime, **pgvector** (768-dim embeddings, HNSW) for retrieval, pg_cron for the nightly demo reset
- **Gemini** for drafting questions, study packs and retrieval-augmented answers, with hedged parallel requests and time budgets for an overloaded free tier
- **pdf-lib** for result slips and report cards; **mammoth**, **unpdf** and **read-excel-file** for imports
- **Vercel** (Fluid compute, Dublin region next to the database)

## Architecture notes

- Multi-tenant from day one: every school is a workspace; plans, limits and usage tracking live in the database, so paid tiers can be switched on without a rewrite.
- Students don't need accounts: an HMAC-signed httpOnly cookie identifies them; exam-hall stations use a separate signed cookie with a supervisor PIN.
- Answer keys never reach the browser; marking, deadlines and one-attempt rules are enforced on the server.
- The demo school (24 students, 5 subjects, realistic results) is regenerated every night by a Postgres function.

## Run locally

```bash
npm install
cp .env.example .env.local   # Supabase URL + publishable key, SUPABASE_SECRET_KEY, GEMINI_API_KEY, STUDENT_SESSION_SECRET
npm run dev
```

Built by **IBlox** (Abiola Oluyole).
