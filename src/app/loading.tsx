export default function GlobalLoading() {
  return (
    <div className="flex min-h-[65vh] items-center justify-center bg-[var(--band)]">
      <div className="flex flex-col items-center gap-3">
        <div className="h-10 w-10 animate-spin rounded-full border-3 border-[var(--brand)] border-t-transparent" />
        <p className="text-sm font-semibold text-[var(--muted)]">Loading Bechedaw.com...</p>
      </div>
    </div>
  );
}
