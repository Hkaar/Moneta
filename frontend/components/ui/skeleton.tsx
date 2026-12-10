/** Shimmering placeholder block. */
export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      className={`relative overflow-hidden bg-surface [:where(&)]:h-4 [:where(&)]:rounded-sm after:absolute after:inset-0 after:animate-shimmer after:bg-linear-to-r after:from-transparent after:via-field/70 after:to-transparent motion-reduce:after:animate-none ${className}`}
    />
  );
}
