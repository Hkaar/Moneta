/** Cinzel Bold "M" outline on a 64-unit square. Same path as app/icon.svg. */
const M_PATH =
  "M44.45 16.91 44.78 21.38 32.56 42.55Q32.56 42.55 32.17 43.27Q31.77 44 31.38 45.04Q30.99 46.08 30.96 47.09H30.58L28.95 43.5ZM16.56 43.27V46.27H12V45.86Q12.04 45.86 12.35 45.86Q12.66 45.86 12.66 45.86Q13.77 45.86 14.63 45.18Q15.5 44.5 15.66 43.27ZM18.38 43.92Q18.38 43.97 18.38 44.01Q18.38 44.05 18.38 44.13Q18.38 44.79 18.85 45.34Q19.33 45.9 19.99 45.9H20.63V46.27H18.09V43.92ZM19.07 16.91H19.46L20.9 21.03L18.13 46.27H15.28ZM19.46 16.91 32.9 38.98 30.58 47.09 18.4 26.65ZM44.82 16.91 48.73 46.27H42.13L40.04 27.36L44.45 16.91ZM47.45 43.27H48.34Q48.55 44.5 49.4 45.18Q50.25 45.86 51.34 45.86Q51.34 45.86 51.66 45.86Q51.98 45.86 52 45.86V46.27H47.45ZM41.88 43.92H42.16V46.27H39.63V45.9H40.27Q40.95 45.9 41.41 45.34Q41.88 44.79 41.88 44.13Q41.88 44.05 41.88 44.01Q41.88 43.97 41.88 43.92Z";

/** Framed "M" mark beside the MONETA wordmark, which sits on a mint highlighter stroke. */
export function Logo() {
  return (
    <span className="inline-flex items-center gap-2" aria-label="Moneta">
      <svg viewBox="0 0 64 64" className="size-8 shrink-0" aria-hidden="true">
        <path className="fill-marker" d="M0 0h64v64H0z" />
        <path className="fill-none stroke-accent" strokeWidth="4" d="M6 6h52v52H6z" />
        <path className="fill-accent" d={M_PATH} />
      </svg>
      <span className="relative inline-flex h-7 items-center px-2">
        <span className="absolute inset-x-0 top-[11px] h-[7px] rounded-[3px] bg-marker" aria-hidden="true" />
        <span className="relative font-display text-xl/7 font-bold tracking-[0.16em] text-ink">MONETA</span>
      </span>
    </span>
  );
}
