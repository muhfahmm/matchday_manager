import type { DebugSkipProgress } from "./skipProgress";

interface SkipToEndSeasonButtonProps {
  disabled?: boolean;
  error?: string | null;
  busy?: boolean;
  progress?: DebugSkipProgress | null;
  onSkip: () => void;
  onCancel?: () => void;
}

export function SkipToEndSeasonButton({
  disabled = false,
  error,
  busy = false,
  progress,
  onSkip,
  onCancel,
}: SkipToEndSeasonButtonProps) {
  const percent =
    progress && progress.total > 0
      ? Math.min(
          100,
          Math.round((progress.completed / progress.total) * 100)
        )
      : null;
  return (
    <span className="flex flex-col items-start gap-1" aria-live="polite">
      <span className="flex items-center gap-2">
        <button
          type="button"
          onClick={onSkip}
          disabled={disabled || busy}
          className="cursor-pointer rounded-menu border border-fuchsia-500/50 bg-fuchsia-500/10 px-3 py-1.5 text-xs font-bold text-fuchsia-200 hover:border-fuchsia-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy
            ? `DEBUG: ${progress?.phase ?? "Drawing Competitions"}…`
            : "DEBUG: Skip to End Season"}
        </button>
        {busy && onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-menu border border-red-500/50 px-2.5 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/10"
          >
            Cancel
          </button>
        )}
      </span>
      {busy && progress && (
        <span className="w-full min-w-48 text-[10px] text-ink-muted">
          <span>
            {progress.phase}
            {progress.total > 0
              ? ` · ${progress.completed}/${progress.total}`
              : progress.completed > 0
                ? ` · ${progress.completed} processed`
                : ""}
            {progress.simulatedMatches > 0
              ? ` · ${progress.simulatedMatches} results`
              : ""}
          </span>
          <span
            role="progressbar"
            aria-label={progress.phase}
            aria-valuemin={0}
            aria-valuemax={progress.total || undefined}
            aria-valuenow={progress.total > 0 ? progress.completed : undefined}
            className="mt-1 block h-1 overflow-hidden rounded-full bg-fuchsia-950/60"
          >
            <span
              className={`block h-full rounded-full bg-fuchsia-400 ${
                percent === null ? "w-2/5 animate-pulse" : ""
              }`}
              style={percent === null ? undefined : { width: `${percent}%` }}
            />
          </span>
        </span>
      )}
      {error && (
        <span role="alert" className="max-w-52 text-[10px] text-red-300">
          {error}
        </span>
      )}
    </span>
  );
}
