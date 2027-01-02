import type React from "react";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "../../i18n/useTranslation";
import { CustomSelect } from "../../components/CustomSelect";
import type {
  FinalLeagueStanding,
  PlayoffTie,
  SeasonMovement,
} from "../../competitionLogic/england/promotionRelegationLogic";
import type {
  EnglandLeagueId,
  Tier7PoolId,
} from "../../competitionLogic/england/promotionRelegationRules";
import { CountryPickerModal } from "./CountryPickerModal";

export interface TeamOption {
  id: string;
  country: string;
  league: string;
  tier: number;
  club_name: string;
  shortname: string;
  ovr: number;
  transfer_budget: number;
  stadium_name: string;
  kit_home_style: string;
  kit_away_style: string;
  kit_third_style?: string;
  logo_image?: string | null;
  kit_home_image?: string | null;
  kit_away_image?: string | null;
  kit_third_image?: string | null;
  board_expectation?: string;
  prediction?: string;
  based_city?: string;
  region?: "NORTH" | "SOUTH" | null;
  target_tier7_pool?: Tier7PoolId | null;
  region_override?: "NORTH" | "SOUTH" | null;
  reputation_label?: string;
  founded?: number;
  nickname?: string;
  board_culture?: string;
  supporter_culture?: string;
  club_status?: string;
  is_selected_club?: boolean | number;
  owner_status?: string;
  finances?: string;
  stadium_capacity?: string;
  training_facilities?: number;
  youth_facilities?: number;
  cup_competitions?: string;
  notable_rivals?: string;
  transfer_policy?: string;
  ucl: boolean;
  uel: boolean;
  uecl: boolean;
}

interface PlayerSummary {
  id: string;
  name: string;
  position: string;
  secondary_position: string | null;
  tertiary_position: string | null;
  nationality: string;
  nationality_iso: string;
  age: number;
  ovr: number;
  pot: number;
  wage: number;
}

function countryMark(country: string): string {
  const words = country.trim().split(/\s+/);
  const initials =
    words.length > 1
      ? words.slice(0, 2).map((word) => Array.from(word)[0]).join("")
      : Array.from(words[0] ?? "").slice(0, 2).join("");
  return initials.toLocaleUpperCase();
}

function getCountries(teams: TeamOption[]) {
  const counts = new Map<string, number>();
  teams.forEach((team) =>
    counts.set(team.country, (counts.get(team.country) ?? 0) + 1)
  );

  return Array.from(counts, ([name, count]) => ({ name, count })).sort(
    (a, b) =>
      b.count - a.count ||
      a.name.localeCompare(b.name, undefined, { sensitivity: "base" })
  );
}

function getCountryLeagues(teams: TeamOption[], country: string) {
  const leagueCounts = new Map<string, { tier: number; count: number }>();
  teams
    .filter((team) => team.country === country)
    .forEach((team) => {
      const league = leagueCounts.get(team.league);
      if (league) {
        league.count += 1;
      } else {
        leagueCounts.set(team.league, { tier: team.tier, count: 1 });
      }
    });

  return Array.from(leagueCounts, ([name, details]) => ({ name, ...details }))
    .sort((a, b) => a.tier - b.tier || a.name.localeCompare(b.name));
}

function sortTeams(teams: TeamOption[]): TeamOption[] {
  return [...teams].sort((a, b) =>
    a.club_name.localeCompare(b.club_name, undefined, { sensitivity: "base" })
  );
}

declare global {
  interface Window {
    matchdayApi?: {
      loadCareerEntries?: (
        saveId: string
      ) => Promise<{
        entries: { key: string; saveId: string; value: string }[];
        saveRevision: number;
      }>;
      writeCareerEntry?: (entry: {
        key: string;
        saveId: string;
        value: string;
        saveRevision: number;
      }) => Promise<void>;
      flushCareerWrites?: () => Promise<void>;
      getTeams: () => Promise<TeamOption[]>;
      getContinentalTeams: () => Promise<
        {
          club_name: string;
          ucl: boolean;
          uel: boolean;
          uecl: boolean;
        }[]
      >;
      getPlayersByClub: (
        clubId: string,
        careerStartDate?: string
      ) => Promise<unknown[]>;
      getAllPlayers: () => Promise<unknown[]>;
      searchPlayers: (filters: {
        query: string;
        clubId?: string;
        excludeClubId: string;
        careerStartDate?: string;
        position?: string;
        role?: string;
        nationality?: string;
        country?: string;
        league?: string;
        minimumAge?: number;
        minimumOvr?: number;
        maximumAge?: number;
        maximumOvr?: number;
        offset?: number;
      }) => Promise<unknown[]>;
      updateTeamImage: (
        clubId: string,
        field: "logo_image" | "kit_home_image" | "kit_away_image" | "kit_third_image",
        imageData: string | null
      ) => Promise<{ ok: boolean }>;
      createCareerSave: (input: {
        clubId: string;
        managerName: string;
        gameDate: string;
        seed: number;
      }) => Promise<{ saveId: string }>;
      getCareerTeams: (saveId: string) => Promise<TeamOption[]>;
      getSeasonMovements: (input: {
        saveId: string;
        seasonYear: number;
      }) => Promise<{
        team_id: string;
        club_name: string;
        from_league: string;
        to_league: string;
        movement: "promotion" | "relegation";
        position: number;
        reason: string;
      }[]>;
      applySeasonTransition: (input: {
        saveId: string;
        seasonYear: number;
        seed: string;
        standings: {
          league: EnglandLeagueId;
          rows: FinalLeagueStanding[];
        }[];
        playoffTies: PlayoffTie[];
        movements: SeasonMovement[];
      }) => Promise<{
        applied: boolean;
        alreadyApplied: boolean;
        saveRevision: number;
      }>;
      processCalendar: (input: {
        currentDate: string;
        fixtures: Record<string, unknown>[];
      }) => Promise<Record<string, unknown>[]>;
      calculateStandings: (input: {
        teams: string[];
        matches: {
          home: string;
          away: string;
          homeScore: number;
          awayScore: number;
        }[];
        zonesByPosition?: Record<number, string>;
        defaultZone?: string;
      }) => Promise<{
        pos: number;
        club: string;
        played: number;
        won: number;
        drawn: number;
        lost: number;
        gf: number;
        ga: number;
        gd: number;
        pts: number;
        form: ("W" | "D" | "L")[];
        zone?: string;
      }[]>;
    };
  }
}

interface TeamPickerScreenProps {
  onBack: () => void;
  onConfirmTeam?: (team: TeamOption, startDate: string) => void;
}

type DetailTab = "overview" | "squad" | "finances" | "history" | "academy";

function formatBudget(amount: number): string {
  const short = (n: number) => n.toFixed(1).replace(/\.0$/, "");
  if (amount >= 1_000_000) return `€${short(amount / 1_000_000)}M`;
  if (amount >= 1_000) return `€${short(amount / 1_000)}K`;
  return `€${amount}`;
}

type ImageField = "logo_image" | "kit_home_image" | "kit_away_image" | "kit_third_image";

const CARD = "rounded-2xl border border-hairline bg-surface p-4";
const LABEL = "block text-[11px] font-medium text-ink-muted";
const FOCUS = "focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright";

/** Warna kit dicampur transparan supaya teks tetap terbaca, termasuk untuk kit putih. */
function tint(color: string, percent: number): string {
  return `color-mix(in srgb, ${color} ${percent}%, transparent)`;
}

function Stat({ label, value, accent }: { label: string; value: React.ReactNode; accent?: boolean }) {
  return (
    <div className={`${CARD} min-w-0`}>
      <span className={LABEL}>{label}</span>
      <span
        className={`tabular mt-1 block break-words text-xl font-extrabold ${
          accent ? "text-accent-bright" : "text-ink"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function Rating({ label, value }: { label: string; value: number }) {
  const score = Math.max(1, Math.min(10, value || 1));
  return (
    <div className={`${CARD} min-w-0`}>
      <div className="flex items-baseline justify-between gap-3">
        <span className={LABEL}>{label}</span>
        <span className="tabular shrink-0 text-sm font-extrabold text-ink">{score}/10</span>
      </div>
      <div className="mt-3 flex gap-1" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => (
          <span
            key={i}
            className={`h-2 flex-1 rounded-full ${i < score ? "bg-amber-400" : "bg-elevated"}`}
          />
        ))}
      </div>
    </div>
  );
}

function JerseyIcon({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 64 64" className="h-16 w-16 drop-shadow-lg" aria-hidden="true">
      <path
        d="M20 10 L26 14 C29 16 35 16 38 14 L44 10 L56 18 L51 30 L44 27 L44 54 L20 54 L20 27 L13 30 L8 18 Z"
        fill={color}
        stroke="rgba(255,255,255,0.35)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TeamPickerScreen({ onBack, onConfirmTeam }: TeamPickerScreenProps) {
  const t = useTranslation("team-picker");
  const isId = t.chooseTeam === "Pilih Tim";

  const tr = (val?: string) => {
    if (!val) return "—";
    const dict = t.values as Record<string, string>;
    if (dict[val]) return dict[val];
    if (val.startsWith("Predicted to finish ") && isId) {
      const rank = val.replace("Predicted to finish ", "").replace(/(st|nd|rd|th)$/i, "");
      return `Diprediksi finis posisi ke-${rank}`;
    }
    return val;
  };

  const [teams, setTeams] = useState<TeamOption[]>([]);
  const [squad, setSquad] = useState<{ clubId: string; players: PlayerSummary[] }>({
    clubId: "",
    players: [],
  });
  const [squadLoading, setSquadLoading] = useState(false);
  const [squadError, setSquadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCountry, setSelectedCountry] = useState("");
  const [selectedLeague, setSelectedLeague] = useState("");
  const [isCountryPickerOpen, setIsCountryPickerOpen] = useState(false);
  const [countryListRefreshing, setCountryListRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [showBudgetInList, setShowBudgetInList] = useState(false);
  const [selectedId, setSelectedId] = useState<string>("");
  const [detailTab, setDetailTab] = useState<DetailTab>("overview");
  const [startDate, setStartDate] = useState<string>(t.startDates[0].value);

  useEffect(() => {
    let active = true;
    if (!window.matchdayApi?.getTeams) {
      setError("Database bridge unavailable. Run the app via Electron (npm run electron:dev).");
      setLoading(false);
      return;
    }

    window.matchdayApi
      .getTeams()
      .then((rows) => {
        if (!active) return;
        setTeams(rows);
        const firstCountry = getCountries(rows)[0]?.name ?? "";
        const firstLeague = getCountryLeagues(rows, firstCountry)[0]?.name ?? "";
        const firstTeam = sortTeams(
          rows.filter(
            (team) =>
              team.country === firstCountry && team.league === firstLeague
          )
        )[0];
        setSelectedCountry(firstCountry);
        setSelectedLeague(firstLeague);
        setSelectedId(firstTeam?.id ?? "");
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load teams from MySQL.");
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const countries = useMemo(() => getCountries(teams), [teams]);

  const countryLeagues = useMemo(
    () => getCountryLeagues(teams, selectedCountry),
    [teams, selectedCountry]
  );

  const filteredTeams = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return sortTeams(
      teams.filter(
        (team) =>
          team.country === selectedCountry &&
          team.league === selectedLeague &&
          (!query || team.club_name.toLocaleLowerCase().includes(query))
      )
    );
  }, [teams, selectedCountry, selectedLeague, search]);

  const selectedLeagueInfo = countryLeagues.find(
    (league) => league.name === selectedLeague
  );
  const selectedLeagueIndex = countryLeagues.findIndex(
    (league) => league.name === selectedLeague
  );

  const selectedTeam =
    teams.find((item) => item.id === selectedId) ?? filteredTeams[0] ?? null;

  const selectLeague = (league: string) => {
    setSelectedLeague(league);
    const firstTeam = sortTeams(
      teams.filter(
        (team) => team.country === selectedCountry && team.league === league
      )
    )[0];
    setSelectedId(firstTeam?.id ?? "");
  };

  const selectCountry = (country: string) => {
    const firstLeague = getCountryLeagues(teams, country)[0]?.name ?? "";
    const firstTeam = sortTeams(
      teams.filter(
        (team) => team.country === country && team.league === firstLeague
      )
    )[0];
    setSelectedCountry(country);
    setSelectedLeague(firstLeague);
    setSelectedId(firstTeam?.id ?? "");
    setSearch("");
  };

  const openCountryPicker = async () => {
    const getTeams = window.matchdayApi?.getTeams;
    if (!getTeams) {
      setError("Database bridge unavailable. Run the app via Electron (npm run electron:dev).");
      return;
    }

    setCountryListRefreshing(true);
    setError(null);
    try {
      const rows = await getTeams();
      const nextCountry = rows.some((team) => team.country === selectedCountry)
        ? selectedCountry
        : getCountries(rows)[0]?.name ?? "";
      const leagues = getCountryLeagues(rows, nextCountry);
      const nextLeague = leagues.some((league) => league.name === selectedLeague)
        ? selectedLeague
        : leagues[0]?.name ?? "";
      const firstTeam = sortTeams(
        rows.filter(
          (team) =>
            team.country === nextCountry && team.league === nextLeague
        )
      )[0];
      const selectedTeamStillExists = rows.some(
        (team) =>
          team.id === selectedId &&
          team.country === nextCountry &&
          team.league === nextLeague
      );

      setTeams(rows);
      setSelectedCountry(nextCountry);
      setSelectedLeague(nextLeague);
      if (!selectedTeamStillExists) setSelectedId(firstTeam?.id ?? "");
      setIsCountryPickerOpen(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load teams from MySQL.");
    } finally {
      setCountryListRefreshing(false);
    }
  };

  const moveLeague = (direction: -1 | 1) => {
    if (countryLeagues.length < 2) return;
    const nextIndex =
      (selectedLeagueIndex + direction + countryLeagues.length) %
      countryLeagues.length;
    selectLeague(countryLeagues[nextIndex].name);
  };

  useEffect(() => {
    let active = true;
    if (!selectedTeam) {
      setSquadLoading(false);
      setSquadError(null);
      return () => {
        active = false;
      };
    }
    if (!window.matchdayApi?.getPlayersByClub) {
      setSquadLoading(false);
      setSquadError("Database bridge unavailable. Run the app via Electron.");
      return () => {
        active = false;
      };
    }

    const clubId = selectedTeam.id;
    setSquadLoading(true);
    setSquadError(null);
    window.matchdayApi
      .getPlayersByClub(clubId)
      .then((rows) => {
        if (active) setSquad({ clubId, players: rows as PlayerSummary[] });
      })
      .catch((err: unknown) => {
        if (!active) return;
        setSquadError(
          err instanceof Error ? err.message : "Failed to load players from the database."
        );
      })
      .finally(() => {
        if (active) setSquadLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedTeam?.id]);

  const players = squad.clubId === selectedTeam?.id ? squad.players : [];
  const averagePotential = players.length
    ? Math.round(players.reduce((total, player) => total + player.pot, 0) / players.length)
    : "—";
  const avgAge = players.length
    ? (players.reduce((s, p) => s + p.age, 0) / players.length).toFixed(1)
    : "—";
  const weeklyWage = players.length
    ? formatBudget(players.reduce((s, p) => s + p.wage, 0))
    : "—";

  const handleRandomTeam = () => {
    if (filteredTeams.length === 0) return;
    const random =
      filteredTeams[Math.floor(Math.random() * filteredTeams.length)];
    setSelectedId(random.id);
  };

  const handleImageUpload = (
    clubId: string,
    field: "logo_image" | "kit_home_image" | "kit_away_image" | "kit_third_image",
    file?: File
  ) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : null;
      if (!dataUrl) return;
      setTeams((prev) =>
        prev.map((item) =>
          item.id === clubId ? { ...item, [field]: dataUrl } : item
        )
      );
      await window.matchdayApi?.updateTeamImage(clubId, field, dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const subTabs: { key: DetailTab; label: string }[] = [
    { key: "overview", label: isId ? "Ringkasan" : "Overview" },
    { key: "squad", label: isId ? "Skuad & Taktik" : "Squad & Tactics" },
    { key: "finances", label: isId ? "Keuangan" : "Finances" },
    { key: "history", label: isId ? "Sejarah & Rivalitas" : "History & Rivals" },
    { key: "academy", label: isId ? "Akademi & Staf" : "Academy & Staff" },
  ];

  const clubColor = selectedTeam?.kit_home_style || "var(--accent-primary)";

  const uploadInput = (field: ImageField) => (
    <input
      type="file"
      accept="image/*"
      className="sr-only"
      onChange={(e) => {
        if (selectedTeam) handleImageUpload(selectedTeam.id, field, e.target.files?.[0]);
        e.target.value = "";
      }}
    />
  );

  const cultureCard = (title: string, dict: unknown, key: string | undefined, fallback: string) => (
    <div className={CARD}>
      <h3 className="mb-2 text-xs font-bold text-ink">{title}</h3>
      <ul className="space-y-2 text-xs leading-relaxed text-ink-muted">
        {((dict as Record<string, string>)[key ?? "med"] ?? fallback).split("|").map((item) => (
          <li key={item.trim()} className="flex gap-2">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-bright" />
            <span>{item.trim()}</span>
          </li>
        ))}
      </ul>
    </div>
  );

  const roundButton = `flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-hairline bg-surface text-lg text-ink-muted transition-colors duration-100 hover:border-accent hover:text-ink disabled:cursor-not-allowed disabled:opacity-30 ${FOCUS}`;

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-canvas text-ink">
      {/* Top bar: judul + negara */}
      <header className="flex shrink-0 flex-col gap-2 border-b border-hairline bg-surface px-4 py-3 sm:flex-row sm:items-center sm:gap-6 sm:px-6">
        <h1 className="shrink-0 text-lg font-extrabold text-ink">{t.chooseTeam}</h1>
        <button
          type="button"
          aria-label={isId ? "Pilih negara" : "Choose country"}
          aria-haspopup="dialog"
          aria-busy={countryListRefreshing}
          disabled={countries.length === 0 || countryListRefreshing}
          onClick={() => void openCountryPicker()}
          className={`flex h-10 min-w-0 cursor-pointer items-center gap-2 self-start rounded-menu border border-hairline bg-elevated pl-1.5 pr-3.5 text-xs font-semibold text-ink transition-colors duration-100 hover:border-accent disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto ${FOCUS}`}
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-menu bg-canvas text-[10px] font-bold text-accent-bright">
            {countryMark(selectedCountry || t.countries)}
          </span>
          <span className="max-w-[min(48vw,240px)] truncate">
            {selectedCountry ? tr(selectedCountry) : t.countries}
          </span>
          <span className="tabular shrink-0 text-[10px] text-ink-muted">
            {countryListRefreshing
              ? isId
                ? "Memuat..."
                : "Loading..."
              : countries.find((country) => country.name === selectedCountry)
                  ?.count ?? 0}
          </span>
          <span aria-hidden="true" className="text-ink-muted">⌄</span>
        </button>
      </header>

      {isCountryPickerOpen && (
        <CountryPickerModal
          isId={isId}
          countries={countries}
          selectedCountry={selectedCountry}
          translate={(name) => tr(name)}
          onSelect={selectCountry}
          onClose={() => setIsCountryPickerOpen(false)}
        />
      )}

      <div className="team-picker-scroll min-h-0 flex-1 overflow-y-auto lg:grid lg:grid-cols-[340px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden 2xl:grid-cols-[380px_minmax(0,1fr)]">
        {/* Daftar klub */}
        <section className="flex h-[420px] min-w-0 flex-col border-b border-hairline bg-surface lg:h-auto lg:min-h-0 lg:border-b-0 lg:border-r">
          <div className="shrink-0 space-y-3 p-4 pb-3">
            <div className="flex items-center gap-2 rounded-2xl border border-hairline bg-elevated p-2">
              <button
                type="button"
                aria-label={t.previousLeague}
                title={t.previousLeague}
                disabled={countryLeagues.length < 2}
                onClick={() => moveLeague(-1)}
                className={roundButton}
              >
                ‹
              </button>
              <div className="min-w-0 flex-1 text-center">
                <span className="block truncate text-sm font-extrabold text-ink">
                  {selectedLeague || "—"}
                </span>
                {selectedLeagueInfo && (
                  <span className="block text-[11px] text-ink-muted">
                    {t.tier} {selectedLeagueInfo.tier} · {selectedLeagueInfo.count} {t.teamsLabel}
                  </span>
                )}
              </div>
              <button
                type="button"
                aria-label={t.nextLeague}
                title={t.nextLeague}
                disabled={countryLeagues.length < 2}
                onClick={() => moveLeague(1)}
                className={roundButton}
              >
                ›
              </button>
            </div>

            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
              className="h-10 w-full rounded-xl border border-hairline bg-elevated px-3 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />

            <div className="flex items-center justify-between gap-2">
              <div className="flex rounded-xl border border-hairline bg-elevated p-1">
                {[false, true].map((budget) => (
                  <button
                    key={String(budget)}
                    type="button"
                    aria-pressed={showBudgetInList === budget}
                    onClick={() => setShowBudgetInList(budget)}
                    className={`cursor-pointer rounded-lg px-3 py-1.5 text-[11px] font-bold transition ${FOCUS} ${
                      showBudgetInList === budget ? "bg-accent text-canvas" : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    {budget ? "Budget" : t.ovr}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleRandomTeam}
                disabled={filteredTeams.length === 0}
                className={`min-w-0 cursor-pointer truncate rounded-xl border border-hairline bg-elevated px-3 py-2 text-[11px] font-bold text-ink transition-colors duration-100 hover:border-accent disabled:cursor-not-allowed disabled:opacity-40 ${FOCUS}`}
              >
                ⇄ {t.randomTeam}
              </button>
            </div>
          </div>

          <div className="team-picker-scroll min-h-0 flex-1 space-y-1.5 overflow-y-auto px-3 pb-3 pt-0.5">
            {loading && <p className="py-8 text-center text-xs text-ink-muted">{t.loading}</p>}
            {error && (
              <p className="rounded-xl border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200">
                {error}
              </p>
            )}
            {!loading && !error && filteredTeams.length === 0 && (
              <p className="py-8 text-center text-xs text-ink-muted">{t.noClubsFound}</p>
            )}
            {!loading &&
              !error &&
              filteredTeams.map((team) => {
                const active = selectedTeam?.id === team.id;
                return (
                  <button
                    key={team.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedId(team.id)}
                    className={`flex min-h-[56px] w-full shrink-0 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-left transition ${FOCUS} ${
                      active
                        ? "border-accent bg-accent/15"
                        : "border-transparent hover:border-hairline hover:bg-elevated"
                    }`}
                  >
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-canvas text-[10px] font-extrabold text-ink"
                      style={{ borderColor: team.kit_home_style }}
                    >
                      {team.logo_image ? (
                        <img src={team.logo_image} alt="" className="h-full w-full object-contain" />
                      ) : (
                        team.shortname
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-bold text-ink">
                        {team.club_name}
                      </span>
                      <span className="block truncate text-[11px] text-ink-muted">
                        {tr(team.board_expectation ?? "Mid-table")}
                      </span>
                    </span>
                    <span className="tabular shrink-0 rounded-lg bg-canvas px-2 py-1 text-xs font-extrabold text-accent-bright">
                      {showBudgetInList ? formatBudget(team.transfer_budget) : team.ovr}
                    </span>
                  </button>
                );
              })}
          </div>
        </section>

        {/* Detail klub */}
        <main className="team-picker-scroll min-w-0 p-4 sm:p-6 lg:min-h-0 lg:overflow-y-auto">
          {selectedTeam && (
            <div className="mx-auto flex max-w-5xl flex-col gap-4">
              {/* Hero */}
              <div
                className="relative overflow-hidden rounded-3xl border border-hairline bg-surface p-5 sm:p-6"
                style={{
                  backgroundImage: `linear-gradient(120deg, ${tint(clubColor, 42)}, ${tint(clubColor, 8)} 65%)`,
                }}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full border-[28px]"
                  style={{ borderColor: tint(clubColor, 18) }}
                />
                <div className="relative flex flex-wrap items-center gap-4">
                  <label
                    title="Upload club logo"
                    className="flex h-20 w-20 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border border-hairline bg-canvas text-xl font-extrabold text-ink transition-colors duration-100 hover:border-accent focus-within:ring-2 focus-within:ring-accent-bright"
                  >
                    {selectedTeam.logo_image ? (
                      <img
                        src={selectedTeam.logo_image}
                        alt={selectedTeam.club_name}
                        className="h-full w-full object-contain p-1"
                      />
                    ) : (
                      selectedTeam.shortname
                    )}
                    {uploadInput("logo_image")}
                  </label>
                  <div className="min-w-0 flex-1 basis-52">
                    <h2 className="break-words text-2xl font-black leading-tight text-ink sm:text-3xl">
                      {selectedTeam.club_name}
                    </h2>
                    <p className="mt-1 text-sm text-ink-muted">
                      {tr(selectedTeam.prediction ?? `${selectedTeam.ovr} ${t.ovr}`)}
                    </p>
                  </div>
                </div>
                <dl className="relative mt-4 flex flex-wrap gap-2 text-xs">
                  {[
                    [t.nation, tr(selectedTeam.country)],
                    [t.based, selectedTeam.based_city ?? "—"],
                    [t.reputation, tr(selectedTeam.reputation_label ?? "National")],
                  ].map(([label, value]) => (
                    <div key={label} className="flex gap-1.5 rounded-full border border-hairline bg-canvas/70 px-3 py-1.5">
                      <dt className="text-ink-muted">{label}</dt>
                      <dd className="font-bold text-ink">{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                <Stat label={isId ? "OVR Skuad" : "Squad OVR"} value={selectedTeam.ovr} accent />
                <Stat label={t.transferBudget} value={formatBudget(selectedTeam.transfer_budget)} />
                <Stat label={isId ? "Tagihan Gaji/Mgg" : "Weekly Wage"} value={weeklyWage} />
                <Stat label={isId ? "Rata-rata Usia" : "Avg Age"} value={avgAge} />
              </div>

              <div className="team-picker-scroll flex shrink-0 gap-1 overflow-x-auto rounded-2xl border border-hairline bg-surface p-1">
                {subTabs.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    aria-pressed={detailTab === tab.key}
                    onClick={() => setDetailTab(tab.key)}
                    className={`shrink-0 grow cursor-pointer whitespace-nowrap rounded-xl px-4 py-2.5 text-xs font-bold transition ${FOCUS} ${
                      detailTab === tab.key
                        ? "bg-accent text-canvas"
                        : "text-ink-muted hover:bg-elevated hover:text-ink"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {detailTab === "overview" && (
                <div className="flex flex-col gap-3">
                  <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                    <div className={`${CARD} flex flex-col gap-4`}>
                      <div className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
                        <div>
                          <span className={LABEL}>{t.founded}</span>
                          <span className="tabular font-bold text-ink">
                            {selectedTeam.founded && selectedTeam.founded > 0 ? selectedTeam.founded : "—"}
                          </span>
                        </div>
                        <div>
                          <span className={LABEL}>{t.nickname}</span>
                          <span className="font-bold text-ink">{selectedTeam.nickname ?? "—"}</span>
                        </div>
                      </div>
                      <div>
                        <h3 className="mb-2 text-xs font-bold text-ink">{t.kits}</h3>
                        <div className="grid grid-cols-3 gap-2">
                          {(
                            [
                              { field: "kit_home_image", label: t.home, color: selectedTeam.kit_home_style, image: selectedTeam.kit_home_image },
                              { field: "kit_away_image", label: t.away, color: selectedTeam.kit_away_style, image: selectedTeam.kit_away_image },
                              { field: "kit_third_image", label: t.third, color: selectedTeam.kit_third_style ?? "#64748b", image: selectedTeam.kit_third_image },
                            ] as const
                          ).map((kit) => (
                            <label
                              key={kit.field}
                              title={`Upload ${kit.label} kit`}
                              className="flex min-w-0 cursor-pointer flex-col items-center gap-2 rounded-xl border border-hairline bg-elevated p-3 transition-colors duration-100 hover:border-accent focus-within:ring-2 focus-within:ring-accent-bright"
                            >
                              {kit.image ? (
                                <img src={kit.image} alt={`${selectedTeam.club_name} ${kit.label}`} className="h-16 w-16 object-contain" />
                              ) : (
                                <JerseyIcon color={kit.color} />
                              )}
                              <span className="text-[11px] font-bold text-ink">{kit.label}</span>
                              {uploadInput(kit.field)}
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-1">
                      {cultureCard(t.boardCulture, t.tiers.board_culture, selectedTeam.board_culture, "Play entertaining football")}
                      {cultureCard(t.supporterCulture, t.tiers.supporter_culture, selectedTeam.supporter_culture, "Play attacking football")}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    <div className={`${CARD} min-w-0`}>
                      <span className={LABEL}>{t.stadium}</span>
                      <span className="mt-1 block break-words text-sm font-bold text-ink">
                        {selectedTeam.stadium_name}
                      </span>
                      <span className="block text-[11px] text-ink-muted">
                        {selectedTeam.stadium_capacity ?? ""}
                      </span>
                    </div>
                    <Rating label={t.trainingFacilities} value={Number(selectedTeam.training_facilities ?? 7)} />
                    <Rating label={t.youthFacilities} value={Number(selectedTeam.youth_facilities ?? 7)} />
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div className={CARD}>
                      <span className={LABEL}>{t.cupCompetitions}</span>
                      <span className="text-sm font-semibold text-ink">
                        {selectedTeam.cup_competitions ?? "FA Cup | Carabao Cup"}
                      </span>
                    </div>
                    <div className={CARD}>
                      <span className={LABEL}>{t.notableRivals}</span>
                      <span className="text-sm font-semibold text-ink">
                        {selectedTeam.notable_rivals ?? "—"}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {detailTab === "squad" && (
                <div className="flex flex-col gap-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <Stat label={isId ? "Formasi Default" : "Default Formation"} value="4-2-3-1" accent />
                    <Stat
                      label={isId ? "Total Pemain" : "Squad Size"}
                      value={squadLoading ? "…" : players.length || "—"}
                    />
                    <Stat
                      label={isId ? "Rata-rata Potensi" : "Average Potential"}
                      value={squadLoading ? "…" : averagePotential}
                    />
                  </div>
                  <div className={CARD}>
                    <h3 className="mb-3 text-sm font-bold text-ink">
                      {isId ? "Skuad Tim" : "Team Squad"}
                      {!squadLoading && ` (${players.length})`}
                    </h3>
                    {squadLoading && (
                      <p className="text-xs text-ink-muted">
                        {isId ? "Memuat data pemain..." : "Loading player data..."}
                      </p>
                    )}
                    {!squadLoading && squadError && (
                      <p role="alert" className="text-xs text-red-300">
                        {squadError}
                      </p>
                    )}
                    {!squadLoading && !squadError && players.length === 0 && (
                      <p className="text-xs text-ink-muted">
                        {isId ? "Belum ada data pemain untuk tim ini." : "No player data for this team."}
                      </p>
                    )}
                    <ul className="flex flex-col gap-2">
                      {!squadLoading &&
                        !squadError &&
                        players.map((p) => (
                          <li key={p.id} className="flex items-center gap-3 rounded-xl bg-elevated px-3 py-2.5">
                            <span className="flex h-9 w-12 shrink-0 items-center justify-center rounded-lg bg-canvas text-[10px] font-bold text-ink-muted">
                              {p.position}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-bold text-ink">{p.name}</span>
                              <span className="block truncate text-[11px] text-ink-muted">
                                {p.age} {isId ? "tahun" : "years"} · {tr(p.nationality)}
                                {[p.secondary_position, p.tertiary_position]
                                  .filter(Boolean)
                                  .map((position) => ` · ${position}`)
                                  .join("")}
                              </span>
                            </span>
                            <span className="shrink-0 text-right">
                              <span className="block tabular text-sm font-extrabold text-accent-bright">
                                OVR {p.ovr}
                              </span>
                              <span className="block tabular text-[10px] text-ink-muted">
                                POT {p.pot} ·{" "}
                                {isId
                                  ? `${formatBudget(p.wage)}/minggu`
                                  : `${formatBudget(p.wage)}/wk`}
                              </span>
                            </span>
                          </li>
                        ))}
                    </ul>
                  </div>
                </div>
              )}

              {detailTab === "finances" && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Stat label={t.transferBudget} value={formatBudget(selectedTeam.transfer_budget)} accent />
                  <Stat label={isId ? "Status Keuangan" : "Financial Status"} value={tr(selectedTeam.finances ?? "Secure")} />
                  <Stat label={isId ? "Status FFP / PSR" : "FFP / PSR Status"} value="Compliant (+€24M headroom)" />
                  <Stat label={isId ? "Sponsor Utama" : "Main Sponsor"} value="Until June 2028" />
                </div>
              )}

              {detailTab === "history" && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Stat label={t.notableRivals} value={selectedTeam.notable_rivals ?? "—"} />
                  <Stat label={isId ? "Prediksi Musim Ini" : "Season Prediction"} value={tr(selectedTeam.prediction ?? "Mid-table")} accent />
                </div>
              )}

              {detailTab === "academy" && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Rating label={t.youthFacilities} value={Number(selectedTeam.youth_facilities ?? 7)} />
                  <Stat label={isId ? "Jaringan Scouting" : "Scouting Network"} value="Europe & South America" />
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-hairline bg-surface px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={onBack}
          className={`h-11 cursor-pointer rounded-xl border border-hairline bg-elevated px-5 text-sm font-semibold text-ink transition-colors duration-100 hover:border-accent ${FOCUS}`}
        >
          ‹<span className="sr-only sm:not-sr-only sm:ml-1">{t.back}</span>
        </button>

        <div className="flex min-w-0 flex-wrap items-center justify-end gap-2 sm:gap-3">
          <div className="flex items-center gap-2">
            <span className="hidden text-xs font-medium text-ink-muted sm:inline">{t.startDate}</span>
            <CustomSelect
              value={startDate}
              ariaLabel="Game Start Date"
              options={t.startDates}
              onChange={setStartDate}
              menuWidthClass="w-56"
            />
          </div>
          <button
            type="button"
            disabled={!selectedTeam}
            onClick={() => selectedTeam && onConfirmTeam?.(selectedTeam, startDate)}
            className={`h-11 cursor-pointer rounded-xl bg-accent px-4 text-sm font-extrabold sm:px-6 text-canvas transition-colors duration-100 hover:bg-accent-bright disabled:cursor-not-allowed disabled:opacity-40 ${FOCUS}`}
          >
            {t.confirmButton} ›
          </button>
        </div>
      </footer>
    </div>
  );
}