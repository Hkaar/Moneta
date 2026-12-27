import { Info } from "@/components/animate-ui/icons/info";

/** Notice badge, e.g. "Opinion, 2009–2017. Not financial advice." */
export function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex h-6 items-center gap-2 self-start rounded-lg border border-line bg-surface px-2 font-mono text-xs text-muted squircle">
      <Info size={14} aria-hidden className="text-accent" />
      {children}
    </span>
  );
}
