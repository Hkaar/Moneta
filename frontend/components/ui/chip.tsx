import { AnimateIcon } from "@animate-ui/react/icons";
import { X } from "@/components/animate-ui/icons/x";
import { CHIP, ICON } from "./styles";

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
      <AnimateIcon animateOnHover asChild>
        <button
          type="button"
          aria-label={removeLabel}
          onClick={onRemove}
          className="-mr-2 inline-flex size-7 items-center justify-center rounded-sm text-muted transition-colors hover:bg-line hover:text-ink"
        >
          <X {...ICON} />
        </button>
      </AnimateIcon>
    </span>
  );
}
