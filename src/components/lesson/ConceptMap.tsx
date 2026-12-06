"use client";

import { useMemo, useState } from "react";

interface Node { id: string; label: string; page?: number | null }
interface Edge { from: string; to: string; label?: string }

/** Interactive concept map: tap an idea to highlight what it connects to. */
export default function ConceptMap({ nodes, edges }: { nodes: Node[]; edges: Edge[] }) {
  const [active, setActive] = useState<string | null>(null);
  const W = 720, H = 520, cx = W / 2, cy = H / 2;
  const pos = useMemo(() => {
    // the most connected idea goes in the middle, the rest around it
    const degree = new Map(nodes.map((n) => [n.id, 0]));
    edges.forEach((e) => { degree.set(e.from, (degree.get(e.from) || 0) + 1); degree.set(e.to, (degree.get(e.to) || 0) + 1); });
    const sorted = [...nodes].sort((a, b) => (degree.get(b.id) || 0) - (degree.get(a.id) || 0));
    const p = new Map<string, { x: number; y: number }>();
    if (!sorted.length) return p;
    p.set(sorted[0].id, { x: cx, y: cy });
    const rest = sorted.slice(1);
    rest.forEach((n, i) => {
      const ring = rest.length > 9 && i % 2 ? 1 : 0;
      const a = (i / rest.length) * Math.PI * 2 - Math.PI / 2;
      const rx = ring ? 300 : 230, ry = ring ? 215 : 165;
      p.set(n.id, { x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry });
    });
    return p;
  }, [nodes, edges, cx, cy]);

  const linked = new Set<string>();
  if (active) edges.forEach((e) => { if (e.from === active) linked.add(e.to); if (e.to === active) linked.add(e.from); });
  const activeNode = nodes.find((n) => n.id === active);

  if (!nodes.length) return <p className="text-sm text-muted">No concept map for this lesson.</p>;
  return (
    <div>
      <div className="overflow-x-auto -mx-2">
        <svg viewBox={`0 0 ${W} ${H}`} className="min-w-[620px] w-full" role="img" aria-label="Concept map of the lesson's main ideas">
          {edges.map((e, i) => {
            const a = pos.get(e.from), b = pos.get(e.to);
            if (!a || !b) return null;
            const on = active && (e.from === active || e.to === active);
            return (
              <g key={i} opacity={active && !on ? 0.15 : 1}>
                <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={on ? "var(--brand-500)" : "var(--line-2)"} strokeWidth={on ? 2.5 : 1.5} />
                {e.label && (on || !active) && (
                  <text x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 - 4} textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--muted)" stroke="white" strokeWidth="4" paintOrder="stroke">{e.label}</text>
                )}
              </g>
            );
          })}
          {nodes.map((n, i) => {
            const p = pos.get(n.id);
            if (!p) return null;
            const isA = n.id === active, isL = linked.has(n.id);
            const w = Math.min(190, Math.max(90, n.label.length * 7.4 + 28));
            return (
              <g key={n.id} transform={`translate(${p.x - w / 2},${p.y - 20})`} opacity={active && !isA && !isL ? 0.3 : 1}
                onClick={() => setActive(isA ? null : n.id)} style={{ cursor: "pointer" }} role="button" tabIndex={0}
                onKeyDown={(ev) => (ev.key === "Enter" || ev.key === " ") && setActive(isA ? null : n.id)} aria-label={n.label}>
                <rect width={w} height="40" rx="20" fill={isA ? "var(--navy)" : i === 0 && !active ? "var(--brand-500)" : "white"} stroke={isA || isL ? "var(--brand-500)" : "var(--line-2)"} strokeWidth={isA || isL ? 2 : 1.2} />
                <text x={w / 2} y="25" textAnchor="middle" fontSize="13" fontWeight="700" fill={isA || (i === 0 && !active) ? "white" : "var(--ink)"}>{n.label.length > 24 ? `${n.label.slice(0, 23)}…` : n.label}</text>
              </g>
            );
          })}
        </svg>
      </div>
      <p className="text-sm text-muted mt-2">
        {activeNode ? <><b className="text-ink">{activeNode.label}</b> connects to {linked.size} idea{linked.size === 1 ? "" : "s"}{activeNode.page ? ` · page ${activeNode.page}` : ""}. Tap it again to reset.</> : "Tap any idea to see what it connects to."}
      </p>
    </div>
  );
}
