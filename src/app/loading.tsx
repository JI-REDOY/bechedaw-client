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
          <svg
            width="36"
            height="36"
            viewBox="0 0 52 52"
            fill="none"
            aria-hidden="true"
            className="relative z-10"
          >
            <path
              d="M8 10C8 6.686 10.686 4 14 4H28.5C30.1 4 31.6 4.63 32.74 5.76L44.24 17.26C46.58 19.6 46.58 23.4 44.24 25.74L41 29L44.8 32.8C47.1 35.1 47.1 38.9 44.8 41.2L39.2 46.8C38.07 47.93 36.54 48.56 34.95 48.56H14C10.686 48.56 8 45.874 8 42.56V10Z"
              fill="var(--brand)"
            />
            <path
              d="M18 15H27.5C30.8 15 33 17 33 19.8C33 22 31.6 23.7 29.4 24.3C32.2 24.9 34.2 27.1 34.2 30C34.2 33.4 31.5 36 27.5 36H18V15ZM23.2 22.8H26.4C27.8 22.8 28.7 21.9 28.7 20.6C28.7 19.3 27.8 18.5 26.4 18.5H23.2V22.8ZM23.2 32.3H26.9C28.5 32.3 29.5 31.3 29.5 29.8C29.5 28.3 28.5 27.3 26.9 27.3H23.2V32.3Z"
              fill="var(--brand-ink)"
            />
            <circle cx="38.5" cy="14.5" r="3.5" fill="var(--honey)" />
          </svg>
        </div>

        <div className="flex flex-col items-center gap-2">
          <div className="font-display inline-flex items-baseline text-lg font-extrabold tracking-[-0.04em] text-[var(--ink)]">
            Bechedaw
            <span className="ml-[1px] text-[10px] font-bold text-[var(--brand-text)]">.com</span>
          </div>
          <div className="h-[3px] w-28 overflow-hidden rounded-full bg-[var(--surface-tint)]">
            <div className="loader-bar-sweep h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-[var(--brand)] to-[var(--honey)]" />
          </div>
        </div>
      </div>
    </div>
  );
}
