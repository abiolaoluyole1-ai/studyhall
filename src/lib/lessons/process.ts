import "server-only";
import { embed, generateJSON } from "@/lib/ai";
import { createAdminClient } from "@/lib/supabase/admin";
import { chunkPages, extractPages, paginate, type Page } from "./extract";
import { sampleById } from "./samples";

export const LESSON_BUCKET = "studyhall-lessons";

interface StudyPack {
  summary: string;
  key_terms: { term: string; definition: string; page?: number }[];
  concept_map: { nodes: { id: string; label: string; page?: number }[]; edges: { from: string; to: string; label?: string }[] };
  flashcards: { front: string; back: string; page?: number }[];
}

function packPrompt(title: string, pages: Page[]) {
  let budget = 60000;
  const body = pages.map((p) => {
    const t = p.text.slice(0, Math.max(0, budget));
    budget -= t.length;
    return t ? `[Page ${p.page}]\n${t}` : "";
  }).filter(Boolean).join("\n\n");
  return `You are Studyhall, helping a teacher turn their lesson notes into study material for students (age 12+).
Lesson title: "${title}"

LESSON TEXT (with page markers):
${body}

Using ONLY the lesson text above (never outside facts), return JSON with exactly these keys:
- "summary": a clear study summary in 120-220 words, plain English, short paragraphs, may use "- " bullet lines.
- "key_terms": 6-14 objects {"term","definition","page"}: important vocabulary, each definition one sentence, page = where it appears.
- "concept_map": {"nodes":[{"id","label","page"}], "edges":[{"from","to","label"}]} with 6-14 nodes for the main ideas and 6-18 edges; edge labels are short verbs like "contains", "causes", "is a type of". ids are short slugs.
- "flashcards": 8-16 objects {"front","back","page"}: front is a question or term, back a short answer (max 25 words).
Pages must be numbers that exist in the text.`;
}

/** Extract → chunk → embed → AI study pack. Runs in the background after upload. */
export async function processLesson(lessonId: string, input: { kind: "file"; path: string; fileType: "pdf" | "docx" | "text" } | { kind: "text"; text: string } | { kind: "sample"; sampleId: string }) {
  const db = createAdminClient();
  const { data: lesson } = await db.from("sh_lessons").select("id,workspace_id,title").eq("id", lessonId).single();
  if (!lesson) return;
  try {
    let pages: Page[];
    if (input.kind === "file") {
      const { data: file, error } = await db.storage.from(LESSON_BUCKET).download(input.path);
      if (error || !file) throw new Error("Couldn't read the uploaded file.");
      pages = await extractPages(Buffer.from(await file.arrayBuffer()), input.fileType);
    } else if (input.kind === "text") {
      pages = paginate(input.text);
    } else {
      const s = sampleById(input.sampleId);
      if (!s) throw new Error("Unknown sample lesson.");
      pages = s.pages.map((text, i) => ({ page: i + 1, text }));
    }

    const words = pages.reduce((n, p) => n + p.text.split(/\s+/).filter(Boolean).length, 0);
    if (words < 60) throw new Error("We couldn't find enough readable text. If this is a scanned PDF (a photo of pages), try a typed version or paste the text instead.");

    // 1) search index
    const chunks = chunkPages(pages).slice(0, 400);
    const vectors = await embed(chunks.map((c) => c.content), "RETRIEVAL_DOCUMENT", lesson.workspace_id);
    await db.from("sh_chunks").delete().eq("lesson_id", lessonId);
    for (let i = 0; i < chunks.length; i += 100) {
      await db.from("sh_chunks").insert(chunks.slice(i, i + 100).map((c, j) => ({ lesson_id: lessonId, page: c.page, content: c.content, embedding: JSON.stringify(vectors[i + j]) })));
    }

    // 2) study pack
    const pack = await generateJSON<StudyPack>(packPrompt(lesson.title, pages), { workspaceId: lesson.workspace_id, purpose: "study_pack", timeoutMs: 120000, budgetMs: 200000, hedgeMs: 25000 });
    const maxPage = pages.length;
    const fixPage = (p?: number) => (typeof p === "number" && p >= 1 && p <= maxPage ? Math.round(p) : null);
    const cards = (pack.flashcards || []).filter((c) => c.front && c.back).slice(0, 20);
    await db.from("sh_cards").delete().eq("lesson_id", lessonId);
    if (cards.length) await db.from("sh_cards").insert(cards.map((c) => ({ lesson_id: lessonId, front: c.front.slice(0, 300), back: c.back.slice(0, 500), source_page: fixPage(c.page) })));

    await db.from("sh_lessons").update({
      status: "ready",
      error: null,
      page_count: pages.length,
      word_count: words,
      summary: (pack.summary || "").slice(0, 4000),
      key_terms: (pack.key_terms || []).slice(0, 16).map((k) => ({ term: k.term, definition: k.definition, page: fixPage(k.page) })),
      concept_map: pack.concept_map || { nodes: [], edges: [] },
    }).eq("id", lessonId);
  } catch (e) {
    await db.from("sh_lessons").update({ status: "failed", error: (e as Error).message.slice(0, 400) }).eq("id", lessonId);
  }
}
