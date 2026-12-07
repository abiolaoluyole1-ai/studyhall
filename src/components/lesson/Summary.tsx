/** Renders the AI summary: paragraphs and "- " bullet lines, no HTML injection. */
export default function Summary({ text }: { text: string }) {
  const blocks = text.split(/\n\s*\n/);
  return (
    <div className="space-y-3 text-ink-2 leading-relaxed">
      {blocks.map((b, i) => {
        const lines = b.split("\n").map((l) => l.trim()).filter(Boolean);
        if (lines.every((l) => /^[-•*]\s+/.test(l))) {
          return <ul key={i} className="space-y-1.5">{lines.map((l, j) => <li key={j} className="flex gap-2"><span className="text-brand-500 mt-1">•</span><span>{l.replace(/^[-•*]\s+/, "").replace(/\*\*/g, "")}</span></li>)}</ul>;
        }
        return <p key={i}>{b.replace(/\*\*/g, "")}</p>;
      })}
    </div>
  );
}

