import type { InputHTMLAttributes } from "react";

export interface CustomInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "className"> {
  className?: string;
  variant?: "standard" | "bare";
}

export function CustomInput({
  type = "text",
  className = "",
  variant = "standard",
  ...props
}: CustomInputProps) {
  const typeClassName =
    type === "checkbox" || type === "radio"
      ? "h-4 w-4 cursor-pointer accent-accent"
      : type === "range"
        ? "w-full cursor-pointer accent-accent"
        : type === "file"
          ? "w-full cursor-pointer text-xs text-ink file:mr-3 file:rounded-menu file:border-0 file:bg-accent file:px-3 file:py-1.5 file:font-semibold file:text-canvas hover:file:bg-accent-bright"
          : variant === "bare"
            ? "min-w-0 bg-transparent text-sm font-semibold text-ink outline-none placeholder:text-ink-muted disabled:cursor-not-allowed disabled:opacity-60"
            : "min-h-10 w-full rounded-menu border border-hairline/80 bg-gradient-to-br from-elevated to-surface px-3.5 py-2.5 text-sm font-semibold text-ink outline-none transition duration-150 placeholder:font-normal placeholder:text-ink-muted hover:border-accent/50 focus-visible:border-accent disabled:cursor-not-allowed disabled:opacity-60";
  const numberClassName =
    type === "number"
      ? "[font-variant-numeric:tabular-nums] [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      : "";

  return (
    <input
      {...props}
      type={type}
      className={`${typeClassName} ${numberClassName} ${className}`.trim()}
    />
  );
}
