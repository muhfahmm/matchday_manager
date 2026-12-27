interface UserClubMarkerProps {
  label: string;
}

export function UserClubMarker({ label }: UserClubMarkerProps) {
  return (
    <span
      title={label}
      aria-label={label}
      className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-accent/20 text-accent-bright"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        className="h-3 w-3"
      >
        <circle cx="12" cy="8" r="3.25" stroke="currentColor" strokeWidth="2" />
        <path
          d="M5.5 20c.45-3.45 2.8-5.25 6.5-5.25s6.05 1.8 6.5 5.25"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}
