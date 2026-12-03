/** MONETA wordmark with a mint highlighter stroke behind the lower half. */
export function Logo() {
  return (
    <span className="logo" aria-label="Moneta">
      <span className="logo-stroke" aria-hidden="true" />
      <span className="logo-word">MONETA</span>
    </span>
  );
}
