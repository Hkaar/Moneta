/** MONETA wordmark with a mint highlighter stroke behind the lower half. */
export function Logo() {
  return (
    <span className="relative inline-flex h-7 items-center px-2" aria-label="Moneta">
      <span className="absolute inset-x-0 top-[11px] h-[7px] rounded-[3px] bg-marker" aria-hidden="true" />
      <span className="relative font-display text-xl/7 font-bold tracking-[0.16em] text-ink">MONETA</span>
    </span>
  );
}
