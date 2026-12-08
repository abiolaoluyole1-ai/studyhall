import { ImageResponse } from "next/og";
import { Brand, C, OG_SIZE, Paper, ogFonts } from "@/lib/og";

export const runtime = "nodejs";
export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Studyhall: CBT exams, instant marking and report cards for schools";

const rows = [
  ["Mathematics", "86", "A"],
  ["English", "74", "A"],
  ["Basic Science", "68", "B"],
  ["Social Studies", "59", "C"],
];

export default async function Image() {
  return new ImageResponse(
    (
      <Paper>
        <div style={{ display: "flex", width: "100%", padding: "56px 60px 56px 112px", gap: 40 }}>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <Brand size={58} />
            <div style={{ display: "flex", flexDirection: "column", marginTop: 54, fontFamily: "Display", fontSize: 66, lineHeight: 1.04, letterSpacing: -2.5 }}>
              <div style={{ display: "flex" }}>Run your school&apos;s</div>
              <div style={{ display: "flex" }}>
                <div style={{ display: "flex", padding: "0 8px", background: `linear-gradient(transparent 55%, ${C.sun} 55%, ${C.sun} 92%, transparent 92%)` }}>exams on CBT.</div>
              </div>
            </div>
            <div style={{ display: "flex", marginTop: 28, fontSize: 30, color: C.ink2, lineHeight: 1.35, maxWidth: 560 }}>Instant marking, CA and exam totals, and report cards ready to print.</div>
            <div style={{ display: "flex", marginTop: "auto", fontSize: 24, fontWeight: 700, color: C.brand }}>iblox-studyhall.vercel.app</div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", width: 370, alignSelf: "center", background: "#fffdf8", border: `3px solid ${C.ink}`, borderRadius: 22, boxShadow: `10px 10px 0 ${C.sun}`, padding: "26px 28px", transform: "rotate(2deg)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", flexDirection: "column" }}>
                <div style={{ display: "flex", fontSize: 16, fontWeight: 700, color: C.muted, letterSpacing: 2 }}>REPORT CARD</div>
                <div style={{ display: "flex", fontFamily: "Display", fontSize: 30, marginTop: 4 }}>Ada Okafor</div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: 74, height: 74, borderRadius: 37, border: `4px solid ${C.crit}`, color: C.crit, fontFamily: "Display", fontSize: 30, transform: "rotate(-10deg)" }}>1st</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", marginTop: 18 }}>
              {rows.map(([s, n, g]) => (
                <div key={s} style={{ display: "flex", alignItems: "center", padding: "11px 0", borderTop: `2px solid ${C.line}`, fontSize: 23 }}>
                  <div style={{ display: "flex", flex: 1, fontWeight: 700 }}>{s}</div>
                  <div style={{ display: "flex", width: 60, justifyContent: "flex-end", fontWeight: 700 }}>{n}</div>
                  <div style={{ display: "flex", width: 50, justifyContent: "flex-end", fontFamily: "Display", color: g === "A" ? C.ok : C.brand }}>{g}</div>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8, padding: "12px 16px", background: C.navy, color: "#fff", borderRadius: 12, fontSize: 22, fontWeight: 700 }}>
              <div style={{ display: "flex" }}>Average</div>
              <div style={{ display: "flex", color: C.sun }}>71.8%</div>
            </div>
          </div>
        </div>
      </Paper>
    ),
    { ...size, fonts: await ogFonts() },
  );
}
