import "server-only";
import { generateJSON } from "@/lib/ai";
import { QuizQuestion, sanitizeQuestion } from "./types";

/**
 * Reads a school's own questions from the formats teachers actually use.
 *
 * Text / Word / PDF, e.g.
 *   1. What controls the cell?
 *   A. Nucleus   B. Ribosome   C. Vacuole   D. Wall      (one per line, or on one line)
 *   Answer: A
 *   Explanation: ...            (optional)
 *   Topic: ...                  (optional)
 * A "*" before an option also marks it correct. No options + an answer = short answer.
 * "True/False" options or answer = true/false.
 *
 * Spreadsheet / CSV: columns Question, A, B, C, D (E, F), Answer, Explanation, Topic.
 */

const OPT = /^\s*[(\[]?([A-Fa-f])[).\]:-]\s+(.*)$/;
const Q_START = /^\s*(?:q(?:uestion)?\s*)?(\d{1,3})\s*[).:-]\s*(.+)$/i;
const ANSWER = /^\s*(?:correct\s+answer|answer|ans|key|correct)\s*[:.=-]\s*(.+)$/i;
const EXPLAIN = /^\s*(?:explanation|reason|because|why)\s*[:.=-]\s*(.+)$/i;
const TOPIC = /^\s*(?:topic|concept)\s*[:.=-]\s*(.+)$/i;

type Raw = { prompt: string; options: string[]; starred: number | null; answer: string | null; explanation: string; topic: string };

function splitInlineOptions(line: string): string[] | null {
  // "A. x B. y C. z D. w" or "(a) x (b) y ..."
  const parts = line.split(/\s+(?=[(\[]?[A-Fa-f][).\]]\s)/);
  if (parts.length >= 2 && parts.every((p) => OPT.test(p))) return parts;
  return null;
}

function toQuestion(r: Raw): QuizQuestion | null {
  const id = crypto.randomUUID();
  const ans = (r.answer || "").trim();
  const base = { id, prompt: r.prompt.trim(), explanation: r.explanation.trim(), source_page: null, concept: r.topic.trim() };
  const tfOpts = r.options.length === 2 && r.options.every((o) => /^(true|false)$/i.test(o.trim()));
  if (tfOpts || (!r.options.length && /^(true|false|t|f)$/i.test(ans))) {
    let value: boolean | undefined;
    if (/^(true|t)$/i.test(ans)) value = true;
    else if (/^(false|f)$/i.test(ans)) value = false;
    else if (tfOpts && /^[ab]$/i.test(ans)) value = /^true$/i.test(r.options[ans.toUpperCase().charCodeAt(0) - 65]);
    else if (tfOpts && r.starred !== null) value = /^true$/i.test(r.options[r.starred]);
    return value === undefined ? null : sanitizeQuestion({ ...base, type: "tf", options: ["True", "False"], answer: { value } }, id);
  }
  if (r.options.length >= 2) {
    let index = r.starred;
    const letter = ans.match(/^\(?([A-Fa-f])\)?(?:[).\s]|$)/);
    if (letter) index = letter[1].toUpperCase().charCodeAt(0) - 65;
    else if (ans) {
      const hit = r.options.findIndex((o) => o.trim().toLowerCase() === ans.toLowerCase());
      if (hit >= 0) index = hit;
    }
    if (index === null || index < 0 || index >= r.options.length) return null;
    return sanitizeQuestion({ ...base, type: "mcq", options: r.options.map((o) => o.trim()), answer: { index } }, id);
  }
  if (ans) return sanitizeQuestion({ ...base, type: "short", options: [], answer: { accepted: ans.split(/\s*(?:\/|;|,|\bor\b)\s*/i).filter(Boolean) } }, id);
  return null;
}

export function parseQuestionText(text: string): { questions: QuizQuestion[]; skipped: number[] } {
  const lines = text.replace(/\r/g, "").split("\n").map((l) => l.replace(/ /g, " ").trimEnd());
  const raws: Raw[] = [];
  let cur: Raw | null = null;
  let lastField: "prompt" | "option" | "explanation" | null = null;
  for (const line of lines) {
    if (!line.trim()) { lastField = lastField === "prompt" ? "prompt" : null; continue; }
    const q = line.match(Q_START);
    const a = line.match(ANSWER);
    const ex = line.match(EXPLAIN);
    const tp = line.match(TOPIC);
    const inline = splitInlineOptions(line.trim());
    const o = !inline && line.match(OPT);
    if (a && cur) { cur.answer = a[1].trim(); lastField = null; continue; }
    if (ex && cur) { cur.explanation = ex[1]; lastField = "explanation"; continue; }
    if (tp && cur) { cur.topic = tp[1]; lastField = null; continue; }
    if (cur && (inline || o)) {
      for (const p of inline || [line.trim()]) {
        const m = p.match(OPT)!;
        let t = m[2].trim();
        let starred = false;
        if (/^\*|\*$/.test(t) || /\(correct\)$/i.test(t)) { starred = true; t = t.replace(/^\*\s*|\s*\*$|\s*\(correct\)$/gi, ""); }
        if (starred) cur.starred = cur.options.length;
        cur.options.push(t);
      }
      lastField = "option";
      continue;
    }
    if (/^\s*\*\s*[(\[]?[A-Fa-f][).\]]\s/.test(line) && cur) {
      const m = line.replace(/^\s*\*\s*/, "").match(OPT)!;
      cur.starred = cur.options.length;
      cur.options.push(m[2].trim());
      lastField = "option";
      continue;
    }
    if (q) {
      if (cur) raws.push(cur);
      cur = { prompt: q[2], options: [], starred: null, answer: null, explanation: "", topic: "" };
      lastField = "prompt";
      // options written on the same line as the question
      const at = q[2].search(/\s+[(\[]?[Aa][).\]]\s/);
      if (at > 0) {
        const opts = splitInlineOptions(q[2].slice(at).trim());
        if (opts) {
          cur.prompt = q[2].slice(0, at);
          for (const p of opts) cur.options.push(p.match(OPT)![2].trim());
          lastField = "option";
        }
      }
      continue;
    }
    if (cur && lastField === "prompt" && !cur.options.length) { cur.prompt += ` ${line.trim()}`; continue; }
    if (cur && lastField === "explanation") { cur.explanation += ` ${line.trim()}`; continue; }
    if (cur && lastField === "option") { cur.options[cur.options.length - 1] += ` ${line.trim()}`; continue; }
  }
  if (cur) raws.push(cur);
  const questions: QuizQuestion[] = [];
  const skipped: number[] = [];
  raws.forEach((r, i) => {
    const q = toQuestion(r);
    if (q) questions.push(q); else skipped.push(i + 1);
  });
  return { questions, skipped };
}

export function parseQuestionRows(rows: unknown[][]): { questions: QuizQuestion[]; skipped: number[] } {
  if (!rows.length) return { questions: [], skipped: [] };
  const head = rows[0].map((c) => String(c ?? "").trim().toLowerCase());
  const col = (...names: string[]) => head.findIndex((h) => names.some((n) => h === n || h.startsWith(n)));
  const qi = col("question", "questions", "prompt");
  if (qi < 0) return { questions: [], skipped: [] };
  const optCols = ["a", "b", "c", "d", "e", "f"].map((l) => head.findIndex((h) => h === l || h === `option ${l}` || h === `option${l}` || h === `(${l})`));
  const ai = col("answer", "correct", "key"), ei = col("explanation", "reason"), ti = col("topic", "concept");
  const questions: QuizQuestion[] = [];
  const skipped: number[] = [];
  rows.slice(1).forEach((r, i) => {
    const cell = (k: number) => (k >= 0 && r[k] !== null && r[k] !== undefined ? String(r[k]).trim() : "");
    if (!cell(qi)) return;
    const q = toQuestion({ prompt: cell(qi), options: optCols.filter((k) => k >= 0).map(cell).filter(Boolean), starred: null, answer: cell(ai) || null, explanation: cell(ei), topic: cell(ti) });
    if (q) questions.push(q); else skipped.push(i + 2);
  });
  return { questions, skipped };
}

export function parseCsv(text: string): unknown[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (ch !== "\r") cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

/** Last resort for messy documents: the AI copies the questions out exactly as written (it must not invent any). */
export async function aiReadQuestions(text: string, workspaceId: string): Promise<QuizQuestion[]> {
  const prompt = `Below is a teacher's exam paper. Copy out EVERY question exactly as written into JSON. Do not invent, reword or add questions.
- Multiple choice: "type":"mcq", "options" in order, "correct_index" from the answer key if one is given, otherwise your best judgement of the correct option.
- True/false: "type":"tf", "correct": true/false.
- Questions answered with a word or short phrase: "type":"short", "accepted": [answers].
- Skip essay/theory questions that need a long written answer.
- "explanation": one short sentence on why the answer is right.
Return JSON only: {"questions":[{"type":"mcq","prompt":"...","options":["..."],"correct_index":0,"correct":true,"accepted":["..."],"explanation":"..."}]}

PAPER:
${text.slice(0, 30000)}`;
  type R = { type: string; prompt: string; options?: string[]; correct_index?: number; correct?: boolean; accepted?: string[]; explanation?: string };
  const out = await generateJSON<{ questions?: R[] }>(prompt, { workspaceId, purpose: "import", maxTokens: 16000, timeoutMs: 120000, budgetMs: 200000, hedgeMs: 30000 });
  return (out.questions || []).map((r) => sanitizeQuestion({
    type: r.type as QuizQuestion["type"], prompt: r.prompt, options: r.options || [], explanation: r.explanation || "", source_page: null, concept: "",
    answer: r.type === "mcq" ? { index: r.correct_index } : r.type === "tf" ? { value: r.correct } : { accepted: r.accepted },
  }, crypto.randomUUID())).filter((q): q is QuizQuestion => !!q);
}
