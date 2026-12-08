import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const OG_SIZE = { width: 1200, height: 630 };
export const C = { paper: "#fbf8f0", ink: "#17182b", ink2: "#34364d", muted: "#6c6a78", navy: "#1b1c3d", brand: "#3d42cf", sun: "#ffd43b", crit: "#d23b3b", line: "#e6dfcf", ok: "#138a5a" };

export async function ogFonts() {
  const dir = join(process.cwd(), "assets/og");
  const [display, body, bold] = await Promise.all([
    readFile(join(dir, "bricolage-grotesque-latin-800-normal.woff")),
    readFile(join(dir, "figtree-latin-500-normal.woff")),
    readFile(join(dir, "figtree-latin-700-normal.woff")),
  ]);
  return [
    { name: "Display", data: display, weight: 800 as const, style: "normal" as const },
    { name: "Body", data: body, weight: 500 as const, style: "normal" as const },
    { name: "Body", data: bold, weight: 700 as const, style: "normal" as const },
  ];
}

/** Ruled exam paper with a red margin line: the shared backdrop for every share card. */
export function Paper({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: C.paper, fontFamily: "Body", color: C.ink }}>
      {Array.from({ length: 18 }, (_, i) => (
        <div key={i} style={{ position: "absolute", left: 0, right: 0, top: 34 + i * 36, height: 2, background: "rgba(61,66,207,0.08)" }} />
      ))}
      <div style={{ position: "absolute", top: 0, bottom: 0, left: 64, width: 3, background: "rgba(210,59,59,0.35)" }} />
      {children}
    </div>
  );
}

export function Mark({ size = 56 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 34 34">
      <rect x="1" y="1" width="32" height="32" rx="8" fill="#1b1c3d" />
      <rect x="8" y="6.5" width="16" height="21" rx="2.5" fill="#fffdf8" />
      <rect x="10.5" y="11" width="11" height="3.2" rx="1" fill="#ffd43b" />
      <rect x="10.5" y="16.4" width="8" height="1.6" rx=".8" fill="#b9bef8" />
      <rect x="10.5" y="20.2" width="6" height="1.6" rx=".8" fill="#b9bef8" />
      <path d="M19.5 22.2l2.6 2.6 5.4-6.3" fill="none" stroke="#d23b3b" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Brand({ size = 56 }: { size?: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
      <Mark size={size} />
      <div style={{ fontFamily: "Display", fontSize: size * 0.68, letterSpacing: -1, color: C.ink }}>Studyhall</div>
    </div>
  );
}
