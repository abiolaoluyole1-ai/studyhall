export default function Logo({ className = "", light = false }: { className?: string; light?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
        <defs>
          <linearGradient id="sh-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#5d86ff" />
            <stop offset="1" stopColor="#0f1d4a" />
          </linearGradient>
        </defs>
        <rect width="32" height="32" rx="10" fill="url(#sh-g)" />
        <path d="M8 10.5c2.6-.9 5.2-.6 8 1.2 2.8-1.8 5.4-2.1 8-1.2v11c-2.6-.9-5.2-.6-8 1.2-2.8-1.8-5.4-2.1-8-1.2z" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinejoin="round" />
        <path d="M16 11.7v11" stroke="#fff" strokeWidth="1.9" />
        <circle cx="24.5" cy="7.5" r="2.2" fill="#ffb020" />
      </svg>
      <span className={`text-[1.2rem] font-extrabold tracking-tight ${light ? "text-white" : "text-ink"}`}>Studyhall</span>
    </span>
  );
}
