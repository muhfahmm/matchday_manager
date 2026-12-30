interface SkipToEndSeasonButtonProps {
  disabled?: boolean;
  error?: string | null;
  busy?: boolean;
  onSkip: () => void;
}

export function SkipToEndSeasonButton({
  disabled = false,
  error,
  busy = false,
  onSkip,
}: SkipToEndSeasonButtonProps) {
  return (
    <span className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={onSkip}
        disabled={disabled}
        className="cursor-pointer rounded-menu border border-fuchsia-500/50 bg-fuchsia-500/10 px-3 py-1.5 text-xs font-bold text-fuchsia-200 hover:border-fuchsia-400 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? "DEBUG: Drawing Competitions…" : "DEBUG: Skip to End Season"}
      </button>
      {error && (
        <span role="alert" className="max-w-52 text-[10px] text-red-300">
          {error}
        </span>
      )}
    </span>
  );
}
