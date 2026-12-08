import { PDFDocument, PDFFont, PDFPage, rgb, StandardFonts } from "pdf-lib";
import { getTeacher } from "@/lib/auth";
import { classReport, ordinal, StudentReport } from "@/lib/grades";
import { logoBytes } from "@/lib/school";

const NAVY = rgb(0.059, 0.114, 0.29), SUN = rgb(1, 0.69, 0.125), INK = rgb(0.09, 0.12, 0.2), MUTED = rgb(0.42, 0.46, 0.55);
const LINE = rgb(0.84, 0.87, 0.92), SOFT = rgb(0.95, 0.96, 1), WHITE = rgb(1, 1, 1);

const safe = (s: unknown) => String(s ?? "").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").normalize("NFC").replace(/[^\x20-\x7E\xA0-\xFF]/g, "");
function fit(t: string, f: PDFFont, size: number, max: number) { let s = safe(t); if (f.widthOfTextAtSize(s, size) <= max) return s; while (s.length > 1 && f.widthOfTextAtSize(`${s}...`, size) > max) s = s.slice(0, -1); return `${s}...`; }
function wrap(t: string, f: PDFFont, size: number, max: number) {
  const words = safe(t).split(" "); const lines: string[] = []; let cur = "";
  for (const w of words) { const n = cur ? `${cur} ${w}` : w; if (f.widthOfTextAtSize(n, size) > max && cur) { lines.push(cur); cur = w; } else cur = n; }
  if (cur) lines.push(cur); return lines;
}
function hex(c: string | null) { const m = (c || "").match(/^#?([0-9a-f]{6})$/i); if (!m) return NAVY; const n = parseInt(m[1], 16); return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); }

/** Report card PDF: one student (?student=) or the whole class, one page each. */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const t = await getTeacher();
  if (!t) return new Response("Sign in first.", { status: 401 });
  const url = new URL(req.url);
  const data = await classReport((await ctx.params).id, t.workspace.id, url.searchParams.get("term") || undefined);
  if (!data) return new Response("Not found", { status: 404 });
  const only = url.searchParams.get("student");
  const list = only ? data.reports.filter((r) => r.student.id === only) : data.reports;
  if (!list.length) return new Response("No students", { status: 404 });

  const pdf = await PDFDocument.create();
  const reg = await pdf.embedFont(StandardFonts.Helvetica), bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const brand = hex(data.school.brand_color);
  const lb = await logoBytes(data.school.logo_path);
  const logo = lb ? await (lb.png ? pdf.embedPng(lb.bytes) : pdf.embedJpg(lb.bytes)).catch(() => null) : null;
  const W = 595.28, H = 841.89, M = 36;
  const comps = data.term.components;

  const draw = (r: StudentReport) => {
    const p: PDFPage = pdf.addPage([W, H]);
    const tx = (s: string, x: number, y: number, size: number, f = reg, c = INK) => p.drawText(safe(s), { x, y, size, font: f, color: c });
    const center = (s: string, y: number, size: number, f = reg, c = INK) => { const v = safe(s); p.drawText(v, { x: (W - f.widthOfTextAtSize(v, size)) / 2, y, size, font: f, color: c }); };
    // header
    p.drawRectangle({ x: 0, y: H - 6, width: W, height: 6, color: SUN });
    if (logo) { const sc = Math.min(54 / logo.width, 54 / logo.height); p.drawImage(logo, { x: M, y: H - 70, width: logo.width * sc, height: logo.height * sc }); }
    center(data.school.name.toUpperCase(), H - 44, 17, bold, brand);
    let y = H - 60;
    if (data.school.address) { center(data.school.address, y, 9, reg, MUTED); y -= 12; }
    if (data.school.motto) { center(`Motto: ${data.school.motto}`, y, 9, reg, MUTED); y -= 12; }
    y -= 6;
    p.drawRectangle({ x: M, y: y - 20, width: W - 2 * M, height: 22, color: brand });
    center(`STUDENT REPORT CARD  -  ${data.term.name.toUpperCase()}`, y - 13, 10.5, bold, WHITE);
    y -= 40;
    // student box
    const info: [string, string][] = [["Name", r.student.name], ["Exam no.", r.student.code], ["Class", data.cls.name], ["No. in class", String(data.total)]];
    const stats: [string, string][] = [["Total score", `${r.grandTotal}`], ["Average", r.average === null ? "-" : `${r.average}%`], ["Position", r.position ? `${ordinal(r.position)} of ${data.total}` : "-"], ["Subjects", String(r.counted)]];
    p.drawRectangle({ x: M, y: y - 62, width: W - 2 * M, height: 66, color: SOFT, borderColor: LINE, borderWidth: 0.8 });
    info.forEach(([k, v], i) => { tx(k, M + 12, y - 12 - i * 15, 8.5, reg, MUTED); tx(fit(v, bold, 10, 190), M + 80, y - 12 - i * 15, 10, bold); });
    stats.forEach(([k, v], i) => { tx(k, M + 320, y - 12 - i * 15, 8.5, reg, MUTED); tx(v, M + 400, y - 12 - i * 15, 10, bold, i === 2 ? brand : INK); });
    y -= 82;
    // table
    const cols: { label: string; w: number }[] = [{ label: "SUBJECT", w: 120 }, ...comps.map((c) => ({ label: `${c.name.toUpperCase()} (${c.max})`, w: Math.max(46, Math.min(62, 300 / comps.length)) })), { label: "TOTAL", w: 40 }, { label: "GRADE", w: 38 }, { label: "POS.", w: 34 }, { label: "CLASS AVG", w: 46 }];
    const used = cols.reduce((a, c) => a + c.w, 0);
    cols.push({ label: "REMARK", w: W - 2 * M - used });
    const rowH = 18;
    p.drawRectangle({ x: M, y: y - rowH, width: W - 2 * M, height: rowH, color: NAVY });
    let x = M;
    for (const c of cols) { tx(fit(c.label, bold, 6.8, c.w - 6), x + 4, y - 12, 6.8, bold, WHITE); x += c.w; }
    y -= rowH;
    r.subjects.forEach((s, i) => {
      if (i % 2) p.drawRectangle({ x: M, y: y - rowH, width: W - 2 * M, height: rowH, color: SOFT });
      const cells = [s.subject, ...comps.map((c) => (s.parts[c.key] === null ? "-" : String(s.parts[c.key]))), s.total === null ? "ABS" : String(s.total), s.grade, s.position ? ordinal(s.position) : "-", s.classAvg === null ? "-" : String(s.classAvg), s.remark];
      let cx = M;
      cells.forEach((v, k) => {
        const isText = k === 0 || k === cells.length - 1;
        const f = k === 0 || k === comps.length + 1 || k === comps.length + 2 ? bold : reg;
        const val = fit(v, f, 8.5, cols[k].w - 8);
        tx(val, isText ? cx + 4 : cx + (cols[k].w - f.widthOfTextAtSize(val, 8.5)) / 2, y - 12.5, 8.5, f, k === comps.length + 2 && s.grade === "F" ? rgb(0.8, 0.2, 0.2) : INK);
        cx += cols[k].w;
      });
      p.drawLine({ start: { x: M, y: y - rowH }, end: { x: W - M, y: y - rowH }, thickness: 0.4, color: LINE });
      y -= rowH;
    });
    if (!r.subjects.length) { tx("No scores recorded yet for this term.", M + 4, y - 14, 9, reg, MUTED); y -= rowH; }
    p.drawRectangle({ x: M, y, width: W - 2 * M, height: (r.subjects.length || 1) * rowH + rowH, borderColor: LINE, borderWidth: 0.8 });
    y -= 16;
    // grading key
    const key = data.term.grading.map((g, i, a) => `${g.grade} (${g.min}-${i === 0 ? 100 : a[i - 1].min - 1}) ${g.remark}`).join("   ");
    for (const line of wrap(`Grading: ${key}`, reg, 7.5, W - 2 * M)) { tx(line, M, y, 7.5, reg, MUTED); y -= 10; }
    y -= 10;
    // comments
    const box = (title: string, text: string, sig: string) => {
      tx(title, M, y, 9, bold, brand); y -= 6;
      p.drawRectangle({ x: M, y: y - 44, width: W - 2 * M, height: 44, borderColor: LINE, borderWidth: 0.8 });
      let ly = y - 13;
      for (const l of wrap(text || "", reg, 9, W - 2 * M - 16).slice(0, 3)) { tx(l, M + 8, ly, 9); ly -= 12; }
      y -= 58;
      tx(`${sig}: ____________________      Date: ______________`, M, y, 8, reg, MUTED);
      y -= 22;
    };
    box("Class teacher's comment", r.teacherComment, "Signature");
    box("Principal's comment", r.principalComment, "Signature & stamp");
    if (data.term.resumes_on) tx(`Next term begins: ${new Date(data.term.resumes_on).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`, M, y, 9.5, bold);
    p.drawLine({ start: { x: M, y: 34 }, end: { x: W - M, y: 34 }, thickness: 0.6, color: LINE });
    tx("Generated with Studyhall", M, 22, 7.5, reg, MUTED);
    const right = `${data.cls.name} - ${data.term.name}`;
    tx(right, W - M - reg.widthOfTextAtSize(safe(right), 7.5), 22, 7.5, reg, MUTED);
  };
  list.forEach(draw);
  pdf.setTitle(safe(only ? `${list[0].student.name} report card` : `${data.cls.name} report cards`));
  const bytes = await pdf.save();
  const name = safe(only ? `${list[0].student.name}-${data.term.name}` : `${data.cls.name}-${data.term.name}-report-cards`).replace(/[^A-Za-z0-9 _-]/g, "").trim().replace(/\s+/g, "-").slice(0, 90);
  return new Response(Buffer.from(bytes), { headers: { "content-type": "application/pdf", "content-disposition": `attachment; filename="${name}.pdf"`, "cache-control": "no-store" } });
}
