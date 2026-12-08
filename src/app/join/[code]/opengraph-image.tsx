import { ImageResponse } from "next/og";
import { normalizeCode } from "@/lib/codes";
import { Brand, C, OG_SIZE, Paper, ogFonts } from "@/lib/og";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Class invite on Studyhall";

async function classInfo(code: string) {
  const db = createAdminClient();
  const { data: cls } = await db.from("sh_classes").select("name, workspace_id").eq("join_code", code).maybeSingle();
  if (!cls) return null;
  const { data: ws } = await db.from("sh_workspaces").select("name").eq("id", cls.workspace_id).maybeSingle();
  return { name: cls.name as string, school: (ws?.name as string) || "" };
}

export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  const code = normalizeCode(decodeURIComponent((await params).code));
  const c = await classInfo(code);
  const name = c?.name || "Your class";
  const school = c?.school || "";
  const big = name.length > 16 ? 84 : 112;
  return new ImageResponse(
    (
      <Paper>
        <div style={{ display: "flex", flexDirection: "column", width: "100%", padding: "56px 72px 56px 112px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Brand size={52} />
            <div style={{ display: "flex", padding: "10px 20px", background: C.sun, borderRadius: 10, fontSize: 24, fontWeight: 700 }}>Class invite</div>
          </div>
          <div style={{ display: "flex", marginTop: 64, fontSize: 34, fontWeight: 700, color: C.muted }}>You&apos;re invited to join</div>
          <div style={{ display: "flex", marginTop: 6, fontFamily: "Display", fontSize: big, lineHeight: 1, letterSpacing: -3 }}>{name}</div>
          {school && <div style={{ display: "flex", marginTop: 18, fontSize: 36, fontWeight: 700, color: C.ink2 }}>{school}</div>}
          <div style={{ display: "flex", marginTop: "auto", alignItems: "center", gap: 22 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 24px", background: C.navy, color: "#fff", borderRadius: 14, boxShadow: `6px 6px 0 ${C.sun}` }}>
              <div style={{ display: "flex", fontSize: 22, color: "rgba(255,255,255,0.7)" }}>CODE</div>
              <div style={{ display: "flex", fontSize: 40, fontWeight: 700, letterSpacing: 6 }}>{code}</div>
            </div>
            <div style={{ display: "flex", fontSize: 28, color: C.ink2 }}>Tap to join and get your exam number.</div>
          </div>
        </div>
      </Paper>
    ),
    { ...size, fonts: await ogFonts() },
  );
}
