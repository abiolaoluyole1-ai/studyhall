/** Studyhall mark: an exam paper with a highlighter stroke and a red-pen tick. */
export default function Logo({ className = "", light = false }: { className?: string; light?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
        <rect x="1" y="1" width="32" height="32" rx="8" fill="#1b1c3d" />
        <rect x="8" y="6.5" width="16" height="21" rx="2.5" fill="#fffdf8" />
        <rect x="10.5" y="11" width="11" height="3.2" rx="1" fill="#ffd43b" />
        <rect x="10.5" y="16.4" width="8" height="1.6" rx=".8" fill="#b9bef8" />
        <rect x="10.5" y="20.2" width="6" height="1.6" rx=".8" fill="#b9bef8" />
        <path d="M19.5 22.2l2.6 2.6 5.4-6.3" fill="none" stroke="#d23b3b" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className={`text-[1.3rem] font-extrabold tracking-tight ${light ? "text-white" : "text-ink"}`} style={{ fontFamily: "var(--font-display)" }}>Studyhall</span>
    </span>
  );
}
