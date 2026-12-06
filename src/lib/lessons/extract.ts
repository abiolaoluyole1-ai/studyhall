import "server-only";

export interface Page { page: number; text: string }

const clean = (s: string) => s.replace(/\u0000/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();

/** Splits long text with no real pages into ~450-word "pages" so citations still make sense. */
export function paginate(text: string, wordsPerPage = 450): Page[] {
  const paras = clean(text).split(/\n\s*\n/);
  const pages: Page[] = [];
  let buf: string[] = [];
  let count = 0;
  for (const p of paras) {
    const n = p.split(/\s+/).length;
    if (count + n > wordsPerPage && buf.length) {
      pages.push({ page: pages.length + 1, text: buf.join("\n\n") });
      buf = [];
      count = 0;
    }
    buf.push(p);
    count += n;
  }
  if (buf.length) pages.push({ page: pages.length + 1, text: buf.join("\n\n") });
  return pages;
}

export async function extractPages(buf: Buffer, type: "pdf" | "docx" | "text"): Promise<Page[]> {
  if (type === "pdf") {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(new Uint8Array(buf));
    const { text } = await extractText(pdf, { mergePages: false });
    return (text as string[]).map((t, i) => ({ page: i + 1, text: clean(t) })).filter((p) => p.text.length > 0);
  }
  if (type === "docx") {
    const mammoth = await import("mammoth");
    const { value } = await mammoth.extractRawText({ buffer: buf });
    return paginate(value);
  }
  return paginate(buf.toString("utf8"));
}

/** ~900-character overlapping chunks, cut at sentence ends where possible. */
export function chunkPages(pages: Page[], size = 900, overlap = 150) {
  const chunks: { page: number; content: string }[] = [];
  for (const { page, text } of pages) {
    let i = 0;
    while (i < text.length) {
      let end = Math.min(text.length, i + size);
      if (end < text.length) {
        const stop = text.lastIndexOf(". ", end);
        if (stop > i + size * 0.5) end = stop + 1;
      }
      const content = text.slice(i, end).trim();
      if (content.length > 40) chunks.push({ page, content });
      if (end >= text.length) break;
      i = Math.max(end - overlap, i + 1);
    }
  }
  return chunks;
}
