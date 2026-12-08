import { PDFDocument, PDFFont, PDFPage, rgb, StandardFonts } from "pdf-lib";
import { getTeacher } from "@/lib/auth";
import { band, QuizQuestion, sanitizeSettings } from "@/lib/quizzes/types";
import { logoBytes } from "@/lib/school";
import { getStudent } from "@/lib/student";
import { createAdminClient } from "@/lib/supabase/admin";

const NAVY = rgb(0.059, 0.114, 0.29), BRAND = rgb(0.204, 0.38, 1), SUN = rgb(1, 0.69, 0.125);
const INK = rgb(0.09, 0.12, 0.2), MUTED = rgb(0.4, 0.45, 0.55), LINE = rgb(0.86, 0.89, 0.94), SOFT = rgb(0.95, 0.96, 1);
const WHITE_BG = rgb(1, 1, 1);
const OK = rgb(0.07, 0.64, 0.42), CRIT = rgb(0.85, 0.22, 0.22), AMBER = rgb(0.85, 0.55, 0.05);

/** Helvetica only knows Latin-1: map smart punctuation, drop the rest. */
const safe = (s: unknown) => String(s ?? "")
  .replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/…/g, "...")
  .normalize("NFC").replace(/[^\x20-\x7E\xA0-\xFF]/g, "");

function fit(text: string, font: PDFFont, size: number, max: number) {
  let t = safe(text);
  if (font.widthOfTextAtSize(t, size) <= max) return t;
  while (t.length > 1 && font.widthOfTextAtSize(`${t}...`, size) > max) t = t.slice(0, -1);
  return `${t.trimEnd()}...`;
}

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found", { status: 404 });
  const db = createAdminClient();
  const { data: a } = await db.from("sh_attempts").select("*, sh_students(display_name,student_code), sh_quizzes(id,title,workspace_id,settings,sh_classes(name),sh_workspaces(name))").eq("id", id).maybeSingle();
  if (!a?.submitted_at) return new Response("Not found", { status: 404 });
  const quiz = a.sh_quizzes as unknown as { id: string; title: string; workspace_id: string; settings: unknown; sh_classes: { name: string } | null; sh_workspaces: { name: string; logo_path: string | null } | null };
  const st = a.sh_students as unknown as { display_name: string; student_code: string };

  // the student themself, or a teacher in the quiz's workspace
  const [student, teacher] = await Promise.all([getStudent(), getTeacher()]);
  if (student?.id !== a.student_id && teacher?.workspace.id !== quiz.workspace_id) return new Response("Not found", { status: 404 });

  const { data: qs } = await db.from("sh_questions").select("id,type,prompt,concept").eq("quiz_id", quiz.id).order("position");
  const questions = (qs || []) as Pick<QuizQuestion, "id" | "type" | "prompt" | "concept">[];
  const results = (a.results || {}) as Record<string, boolean>;
  const answers = (a.answers || {}) as Record<string, unknown>;
  const score = a.score ?? 0, max = a.max_score || questions.length || 1, pct = Math.round((score / max) * 100);
  const b = band(pct);
  const tone = { ok: OK, brand: BRAND, sun: AMBER, crit: CRIT }[b.tone] || BRAND;
  const tz = new URL(req.url).searchParams.get("tz") || "UTC";
  let when: string;
  try { when = new Date(a.submitted_at).toLocaleString("en-GB", { timeZone: tz, day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }); }
  catch { when = new Date(a.submitted_at).toUTCString(); }

  const pdf = await PDFDocument.create();
  pdf.setTitle(safe(`${st.display_name} - ${quiz.title}`));
  pdf.setAuthor("Studyhall");
  const reg = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const W = 595.28, H = 841.89, M = 44;
  let page: PDFPage = pdf.addPage([W, H]);
  const text = (p: PDFPage, s: string, x: number, y: number, size: number, font = reg, color = INK) => p.drawText(safe(s), { x, y, size, font, color });

  // header band
  page.drawRectangle({ x: 0, y: H - 112, width: W, height: 112, color: NAVY });
  const lb = await logoBytes(quiz.sh_workspaces?.logo_path);
  const logo = lb ? await (lb.png ? pdf.embedPng(lb.bytes) : pdf.embedJpg(lb.bytes)).catch(() => null) : null;
  if (logo) {
    const sc = Math.min(64 / logo.width, 64 / logo.height);
    page.drawRectangle({ x: W - M - 76, y: H - 94, width: 76, height: 76, color: WHITE_BG });
    page.drawImage(logo, { x: W - M - 70 + (64 - logo.width * sc) / 2, y: H - 88 + (64 - logo.height * sc) / 2, width: logo.width * sc, height: logo.height * sc });
  }
  page.drawRectangle({ x: M, y: H - 58, width: 22, height: 22, color: BRAND });
  page.drawRectangle({ x: M + 15, y: H - 44, width: 6, height: 6, color: SUN });
  text(page, "Studyhall", M + 30, H - 54, 20, bold, rgb(1, 1, 1));
  text(page, fit(quiz.sh_workspaces?.name || "", reg, 10, 300), M, H - 84, 10, reg, rgb(0.75, 0.8, 0.92));
  const tag = "RESULT SLIP";
  text(page, tag, W - M - bold.widthOfTextAtSize(tag, 11) - (logo ? 90 : 0), H - 54, 11, bold, SUN);

  // student details
  let y = H - 150;
  const rows: [string, string][] = [
    ["Student", st.display_name], ["Student code", st.student_code], ["Class", quiz.sh_classes?.name || "-"],
    ["Quiz", quiz.title], ["Submitted", when], ["Time taken", a.duration_s ? `${Math.floor(a.duration_s / 60)} min ${a.duration_s % 60} s` : "-"],
  ];
  for (const [k, v] of rows) {
    text(page, k, M, y, 10, reg, MUTED);
    text(page, fit(v, bold, 11, 250), M + 90, y, 11, bold);
    y -= 19;
  }

  // score card
  const cx = W - M - 180, cy = H - 262;
  page.drawRectangle({ x: cx, y: cy, width: 180, height: 122, color: SOFT, borderColor: LINE, borderWidth: 1 });
  page.drawRectangle({ x: cx, y: cy, width: 5, height: 122, color: tone });
  text(page, "SCORE", cx + 20, cy + 98, 9, bold, MUTED);
  const big = `${score} / ${max}`;
  text(page, big, cx + 20, cy + 58, 32, bold, NAVY);
  text(page, `${pct}%  ·  ${b.label}`.replace("·", "-"), cx + 20, cy + 36, 12, bold, tone);
  page.drawRectangle({ x: cx + 20, y: cy + 18, width: 140, height: 6, color: LINE });
  page.drawRectangle({ x: cx + 20, y: cy + 18, width: Math.max(3, 140 * pct / 100), height: 6, color: tone });

  y = H - 300;
  page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 1, color: LINE });

  // topics
  y -= 28;
  text(page, "Performance by topic", M, y, 13, bold, NAVY);
  y -= 22;
  const topics = new Map<string, { r: number; t: number }>();
  for (const q of questions) { const k = q.concept || "General"; const c = topics.get(k) || { r: 0, t: 0 }; c.t++; if (results[q.id]) c.r++; topics.set(k, c); }
  for (const [k, v] of topics) {
    const p = v.r / v.t;
    text(page, fit(k, reg, 10.5, 200), M, y, 10.5);
    page.drawRectangle({ x: M + 215, y: y - 1, width: 200, height: 8, color: SOFT });
    page.drawRectangle({ x: M + 215, y: y - 1, width: Math.max(3, 200 * p), height: 8, color: p >= 0.7 ? OK : p >= 0.4 ? AMBER : CRIT });
    text(page, `${v.r}/${v.t}`, M + 430, y, 10.5, bold);
    y -= 19;
    if (y < 120) break;
  }

  // question by question
  const newPage = () => { page = pdf.addPage([W, H]); y = H - M; };
  y -= 18;
  if (y < 160) newPage();
  text(page, "Question by question", M, y, 13, bold, NAVY);
  y -= 10;
  const header = () => {
    page.drawRectangle({ x: M, y: y - 20, width: W - 2 * M, height: 20, color: NAVY });
    text(page, "#", M + 10, y - 14, 9, bold, rgb(1, 1, 1));
    text(page, "Question", M + 36, y - 14, 9, bold, rgb(1, 1, 1));
    text(page, "Topic", M + 330, y - 14, 9, bold, rgb(1, 1, 1));
    text(page, "Result", W - M - 60, y - 14, 9, bold, rgb(1, 1, 1));
    y -= 20;
  };
  header();
  questions.forEach((q, i) => {
    if (y < 70) { newPage(); header(); }
    if (i % 2 === 1) page.drawRectangle({ x: M, y: y - 20, width: W - 2 * M, height: 20, color: SOFT });
    const ok = !!results[q.id];
    const blank = answers[q.id] === undefined || answers[q.id] === "";
    text(page, String(i + 1), M + 10, y - 14, 9.5, bold, MUTED);
    text(page, fit(q.prompt, reg, 9.5, 285), M + 36, y - 14, 9.5);
    text(page, fit(q.concept || "-", reg, 9, 120), M + 330, y - 14, 9, reg, MUTED);
    text(page, ok ? "Correct" : blank ? "No answer" : "Wrong", W - M - 60, y - 14, 9.5, bold, ok ? OK : CRIT);
    y -= 20;
  });

  // footer on every page
  const ref = id.replace(/-/g, "").slice(0, 10).toUpperCase();
  const settings = sanitizeSettings(quiz.settings as never);
  pdf.getPages().forEach((p, i, all) => {
    p.drawLine({ start: { x: M, y: 44 }, end: { x: W - M, y: 44 }, thickness: 0.8, color: LINE });
    const left = `Ref ${ref}${a.tab_switches ? `  -  Left the quiz screen ${a.tab_switches} time${a.tab_switches === 1 ? "" : "s"}` : ""}${settings.time_limit_min ? `  -  ${settings.time_limit_min} min limit` : ""}`;
    p.drawText(safe(left), { x: M, y: 30, size: 8, font: reg, color: MUTED });
    const right = `Studyhall  -  Page ${i + 1} of ${all.length}`;
    p.drawText(right, { x: W - M - reg.widthOfTextAtSize(right, 8), y: 30, size: 8, font: reg, color: MUTED });
  });

  const bytes = await pdf.save();
  const file = safe(`${st.display_name} ${quiz.title}`).replace(/[^A-Za-z0-9 _-]/g, "").trim().replace(/\s+/g, "-").slice(0, 80) || "result";
  return new Response(Buffer.from(bytes), {
    headers: { "content-type": "application/pdf", "content-disposition": `attachment; filename="${file}-result-slip.pdf"`, "cache-control": "private, no-store" },
  });
}
