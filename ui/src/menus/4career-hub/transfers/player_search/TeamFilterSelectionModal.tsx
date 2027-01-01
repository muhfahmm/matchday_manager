import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { TeamOption } from "../../../2team-picker/TeamPickerScreen";

interface TeamFilterOption {
  value: string;
  label: string;
}

interface TeamFilterSelection {
  country: string;
  league: string;
  clubId: string;
}

interface TeamFilterSelectionModalProps {
  clubs: TeamOption[];
  selectedCountry: string;
  selectedLeague: string;
  selectedClubId: string;
  translateCountry: (country: string) => string;
  title: string;
  anyLabel: string;
  countryLabel: string;
  leagueLabel: string;
  teamLabel: string;
  previousLabel: string;
  nextLabel: string;
  positionLabel: string;
  cancelLabel: string;
  applyLabel: string;
  onApply: (selection: TeamFilterSelection) => void;
  onClose: () => void;
}

function ChevronPickerField({
  label,
  options,
  value,
  previousLabel,
  nextLabel,
  positionLabel,
  onChange,
}: {
  label: string;
  options: TeamFilterOption[];
  value: string;
  previousLabel: string;
  nextLabel: string;
  positionLabel: string;
  onChange: (value: string) => void;
}) {
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value)
  );
  const selectedOption = options[selectedIndex];
  const position = positionLabel
    .replace("{current}", String(selectedIndex + 1))
    .replace("{total}", String(options.length));

  return (
    <section className="rounded-menu border border-hairline bg-elevated/70 p-3">
      <h3 className="mb-2 text-[11px] font-semibold text-ink-muted">{label}</h3>
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          disabled={selectedIndex === 0}
          onClick={() => onChange(options[selectedIndex - 1].value)}
          aria-label={`${previousLabel}: ${label}`}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-menu border border-hairline bg-surface text-ink hover:border-accent disabled:cursor-not-allowed disabled:opacity-40"
        >
          <svg
            viewBox="0 0 20 20"
            fill="none"
            aria-hidden="true"
            className="h-5 w-5"
          >
            <path
              d="m12.5 4.5-5.5 5.5 5.5 5.5"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.8"
            />
          </svg>
        </button>
        <div className="min-w-0 flex-1 text-center">
          <p className="truncate text-sm font-bold text-ink">
            {selectedOption?.label ?? ""}
          </p>
          <p className="mt-1 text-[10px] text-ink-muted">{position}</p>
        </div>
        <button
          type="button"
          disabled={selectedIndex >= options.length - 1}
          onClick={() => onChange(options[selectedIndex + 1].value)}
          aria-label={`${nextLabel}: ${label}`}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-menu border border-hairline bg-surface text-ink hover:border-accent disabled:cursor-not-allowed disabled:opacity-40"
        >
          <svg
            viewBox="0 0 20 20"
            fill="none"
            aria-hidden="true"
            className="h-5 w-5"
          >
            <path
              d="m7.5 4.5 5.5 5.5-5.5 5.5"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.8"
            />
          </svg>
        </button>
      </div>
    </section>
  );
}

export function TeamFilterSelectionModal({
  clubs,
  selectedCountry,
  selectedLeague,
  selectedClubId,
  translateCountry,
  title,
  anyLabel,
  countryLabel,
  leagueLabel,
  teamLabel,
  previousLabel,
  nextLabel,
  positionLabel,
  cancelLabel,
  applyLabel,
  onApply,
  onClose,
}: TeamFilterSelectionModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const countries = useMemo(
    () =>
      Array.from(new Set(clubs.map((club) => club.country))).sort((a, b) =>
        a.localeCompare(b)
      ),
    [clubs]
  );
  const initialCountry =
    (selectedCountry && countries.includes(selectedCountry)
      ? selectedCountry
      : countries.find((country) => country.trim().toLocaleLowerCase().startsWith("a"))) ??
    countries[0] ??
    "";
  const [country, setCountry] = useState(initialCountry);
  const [league, setLeague] = useState(() =>
    clubs.some(
      (club) =>
        club.country === initialCountry && club.league === selectedLeague
    )
      ? selectedLeague
      : ""
  );
  const [clubId, setClubId] = useState(() => {
    const selectedClub = clubs.find((club) => club.id === selectedClubId);
    return selectedClub &&
      selectedClub.country === initialCountry &&
      (!selectedLeague || selectedClub.league === selectedLeague)
      ? selectedClub.id
      : "";
  });
  const countryOptions: TeamFilterOption[] = [
    { value: "", label: anyLabel },
    ...countries.map((item) => ({
      value: item,
      label: translateCountry(item),
    })),
  ];
  const availableLeagues = Array.from(
    clubs
      .filter((club) => !country || club.country === country)
      .reduce((leagues, club) => {
        const currentTier = leagues.get(club.league);
        if (currentTier === undefined || club.tier < currentTier) {
          leagues.set(club.league, club.tier);
        }
        return leagues;
      }, new Map<string, number>())
  )
    .sort(
      ([firstLeague, firstTier], [secondLeague, secondTier]) =>
        firstTier - secondTier || firstLeague.localeCompare(secondLeague)
    )
    .map(([leagueName]) => leagueName);
  const leagueOptions: TeamFilterOption[] = [
    { value: "", label: anyLabel },
    ...availableLeagues.map((item) => ({ value: item, label: item })),
  ];
  const availableClubs = clubs.filter(
    (club) =>
      (!country || club.country === country) &&
      (!league || club.league === league)
  );
  const teamOptions: TeamFilterOption[] = [
    { value: "", label: anyLabel },
    ...availableClubs.map((club) => ({
      value: club.id,
      label: club.club_name,
    })),
  ];

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="m-auto w-[min(560px,calc(100vw-24px))] overflow-hidden rounded-menu border border-hairline bg-surface p-0 text-ink backdrop:bg-black/70"
    >
      <div className="flex max-h-[min(700px,90vh)] flex-col">
        <header className="border-b border-hairline p-4">
          <h2 className="truncate text-base font-extrabold">{title}</h2>
        </header>
        <div className="space-y-3 overflow-y-auto p-4">
          <ChevronPickerField
            label={countryLabel}
            options={countryOptions}
            value={country}
            previousLabel={previousLabel}
            nextLabel={nextLabel}
            positionLabel={positionLabel}
            onChange={(value) => {
              setCountry(value);
              setLeague("");
              setClubId("");
            }}
          />
          <ChevronPickerField
            label={leagueLabel}
            options={leagueOptions}
            value={league}
            previousLabel={previousLabel}
            nextLabel={nextLabel}
            positionLabel={positionLabel}
            onChange={(value) => {
              setLeague(value);
              setClubId("");
            }}
          />
          <ChevronPickerField
            label={teamLabel}
            options={teamOptions}
            value={clubId}
            previousLabel={previousLabel}
            nextLabel={nextLabel}
            positionLabel={positionLabel}
            onChange={(value) => {
              const selectedClub = clubs.find((club) => club.id === value);
              setClubId(value);
              if (selectedClub) {
                setCountry(selectedClub.country);
                setLeague(selectedClub.league);
              }
            }}
          />
        </div>
        <footer className="flex justify-end gap-2 border-t border-hairline p-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-menu border border-hairline bg-elevated px-4 py-2 text-xs font-semibold text-ink hover:border-accent"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => onApply({ country, league, clubId })}
            className="rounded-menu bg-accent px-4 py-2 text-xs font-bold text-canvas hover:bg-accent-bright"
          >
            {applyLabel}
          </button>
        </footer>
      </div>
    </dialog>
  );
}
