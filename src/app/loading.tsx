export default function GlobalLoading() {
  return (
    <div className="hero-bg flex min-h-[calc(100vh-74px)] flex-col items-center justify-center px-4">
      <div className="flex flex-col items-center gap-4">
        <div className="relative flex h-20 w-20 items-center justify-center">
          <span
            aria-hidden="true"
            className="absolute inset-0 animate-spin rounded-full border-2 border-[var(--border)] border-t-[var(--brand)] border-r-[var(--honey)]"
            style={{ animationDuration: '1.1s' }}
          />
          <span
            aria-hidden="true"
            className="absolute inset-2 animate-ping rounded-full bg-[var(--brand-soft)] opacity-50"
            style={{ animationDuration: '1.8s' }}
          />
          <img
            src="/images/logo-mark.png"
            alt="Bechedaw.com"
            width={42}
            height={42}
            className="relative z-10 object-contain drop-shadow-[0_4px_12px_rgba(13,75,63,0.18)]"
          />
        </div>

        <div className="flex flex-col items-center gap-2">
          <div className="font-display inline-flex items-baseline text-lg font-extrabold tracking-[-0.035em] text-[var(--ink)]">
            Bechedaw
            <span className="text-[#F5A321]">.</span>
            <span className="text-[12.5px] font-bold text-[#219C73] dark:text-[#32C2A2]">com</span>
          </div>
          <div className="h-[3px] w-28 overflow-hidden rounded-full bg-[var(--surface-tint)]">
            <div className="loader-bar-sweep h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-[var(--brand)] to-[var(--honey)]" />
          </div>
        </div>
      </div>
    </div>
  );
}
