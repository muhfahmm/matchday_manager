import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "../../../../../i18n/useTranslation";
import { CountryPickerModal } from "../../../../2team-picker/CountryPickerModal";

export interface OtherLeagueTeam {
  country: string;
  league: string;
  tier: number;
  club_name: string;
}

interface OtherLeaguePickerProps {
  selectedCountry: string;
  onSelectCountry: (country: string, teams: OtherLeagueTeam[]) => void;
}

export function OtherLeaguePicker({
  selectedCountry,
  onSelectCountry,
}: OtherLeaguePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [teams, setTeams] = useState<OtherLeagueTeam[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const teamPickerT = useTranslation("team-picker");
  const isId = teamPickerT.chooseTeam === "Pilih Tim";
  const values = teamPickerT.values as Record<string, string>;
  useEffect(() => {
    let active = true;
    const api = window.matchdayApi;
    if (!api?.getTeams) {
      setError(
        isId
          ? "Database klub tidak tersedia."
          : "The club database is unavailable."
      );
      setLoading(false);
      return () => {
        active = false;
      };
    }

    api
      .getTeams()
      .then((rows) => {
        if (!active) return;
        setTeams(
          rows
            .filter(
              (row) =>
                Boolean(row.country) &&
                Boolean(row.league) &&
                Boolean(row.club_name)
            )
            .map(({ country, league, tier, club_name }) => ({
              country,
              league,
              tier,
              club_name,
            }))
        );
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        console.error("Could not load leagues for the other league picker.", loadError);
        setError(
          loadError instanceof Error
            ? loadError.message
            : isId
              ? "Gagal memuat data liga dari database."
              : "Could not load league data from the database."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isId]);

  const countryCounts = useMemo(
    () =>
      Array.from(
        teams.reduce((counts, team) => {
          counts.set(team.country, (counts.get(team.country) ?? 0) + 1);
          return counts;
        }, new Map<string, number>()),
        ([name, count]) => ({ name, count })
      ),
    [teams]
  );

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        disabled={loading || Boolean(error)}
        title={error ?? undefined}
        className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink-muted transition-colors duration-100 hover:text-ink"
      >
        {loading
          ? isId
            ? "Memuat liga…"
            : "Loading leagues…"
          : t.otherLeague ?? (isId ? "Liga Lainnya" : "Other League")}
      </button>
      {error && (
        <span className="max-w-48 text-[10px] text-red-300" role="alert">
          {error}
        </span>
      )}
      {isOpen && (
        <CountryPickerModal
          isId={isId}
          countries={countryCounts}
          selectedCountry={selectedCountry}
          translate={(country) => values[country] ?? country}
          onSelect={(country) => onSelectCountry(country, teams)}
          onClose={() => setIsOpen(false)}
        />
      )}
    </div>
  );
}
