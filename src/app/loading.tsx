export default function GlobalLoading() {
  return (
    <div className="flex min-h-[65vh] items-center justify-center bg-[#F7F5F0]">
      <div className="flex flex-col items-center gap-3">
        <div className="h-10 w-10 animate-spin rounded-full border-3 border-[#0E5A46] border-t-transparent" />
        <p className="text-sm font-semibold text-[#5B645F]">Loading Bechedaw.com...</p>
      </div>
    </div>
  );
}
