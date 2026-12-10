import { CHIP } from "./styles";

/** Filter chip with a remove button. */
export function RemovableChip({
  label,
  removeLabel,
  onRemove,
}: {
  label: string;
  removeLabel: string;
  onRemove: () => void;
}) {
  return (
    <span className={CHIP}>
      {label}
      <button
        type="button"
        aria-label={removeLabel}
        onClick={onRemove}
        className="border-0 bg-transparent p-0 font-mono text-[13px]/5 font-medium text-muted transition-colors hover:text-ink"
      >
        ×
      </button>
    </span>
  );
}
