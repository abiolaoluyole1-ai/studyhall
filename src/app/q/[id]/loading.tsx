export default function Loading() {
  return (
    <section className="min-h-[85vh] bg-navy grid place-items-center" aria-busy="true" aria-label="Loading">
      <div className="w-10 h-10 rounded-full border-4 border-white/20 border-t-sun animate-spin" />
    </section>
  );
}
