export function PageSkeleton({ tiles = 4, rows = 3 }: { tiles?: number; rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading">
      <section className="glow-hero">
        <div className="mx-auto max-w-6xl px-5 pt-8 pb-8">
          <div className="skeleton h-4 w-32" />
          <div className="skeleton h-10 w-64 mt-3" />
          <div className="mt-7 grid grid-cols-2 lg:grid-cols-4 gap-3">
            {Array.from({ length: tiles }).map((_, i) => <div key={i} className="card p-5"><div className="skeleton h-4 w-24" /><div className="skeleton h-8 w-16 mt-4" /></div>)}
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-5 mt-8 grid grid-cols-1 lg:grid-cols-2 gap-4">
        {Array.from({ length: rows }).map((_, i) => <div key={i} className="card-lg p-6"><div className="flex gap-4 items-center"><div className="skeleton w-16 h-16 !rounded-full" /><div className="flex-1"><div className="skeleton h-5 w-40" /><div className="skeleton h-3 w-56 mt-2" /></div></div><div className="skeleton h-9 w-48 mt-5 !rounded-full" /></div>)}
      </div>
    </div>
  );
}
