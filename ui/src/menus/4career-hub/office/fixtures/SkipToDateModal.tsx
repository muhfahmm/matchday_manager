import { useTranslation } from "../../../../i18n/useTranslation";

interface SkipToDateModalProps {
  currentDate: string;
  targetDate: string;
  onCancel: () => void;
  onConfirm: (targetDate: string) => void;
}

export function SkipToDateModal({
  currentDate,
  targetDate,
  onCancel,
  onConfirm,
}: SkipToDateModalProps) {
  const t = useTranslation("career-hub");
  const desc = (t.skipDateDesc ?? "Advance calendar from {from} to {to}?")
    .replace("{from}", currentDate)
    .replace("{to}", targetDate);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-sm rounded-panel border border-hairline bg-surface p-5 shadow-2xl">
        <h4 className="text-sm font-extrabold text-ink">
          {t.skipDateTitle ?? "Skip to Date"}
        </h4>
        <p className="mt-2 text-xs leading-relaxed text-ink-muted">{desc}</p>

        <div className="mt-5 flex justify-end gap-2 text-xs">
          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3.5 py-2 font-semibold text-ink hover:bg-surface"
          >
            {t.btnCancel ?? "Cancel"}
          </button>
          <button
            type="button"
            onClick={() => onConfirm(targetDate)}
            className="cursor-pointer rounded-menu bg-accent px-3.5 py-2 font-bold text-white hover:bg-accent-bright"
          >
            {t.btnConfirmSkip ?? "Confirm Skip"}
          </button>
        </div>
      </div>
    </div>
  );
}
