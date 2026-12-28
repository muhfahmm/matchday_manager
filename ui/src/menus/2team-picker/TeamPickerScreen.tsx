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
  age: number;
  ovr: number;
  pot: number;
  wage: number;
}

declare global {
  interface Window {
    matchdayApi?: {
      getTeams: () => Promise<TeamOption[]>;
      getContinentalTeams: () => Promise<
        {
          club_name: string;
          ucl: boolean;
          uel: boolean;
          uecl: boolean;
        }[]
      >;
      getPlayersByClub: (clubId: string) => Promise<unknown[]>;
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
      }) => Promise<{ applied: boolean; alreadyApplied: boolean }>;
    };
  }
}

interface TeamPickerScreenProps {
  onBack: () => void;
  onConfirmTeam?: (team: TeamOption, startDate: string) => void;
}

type DetailTab = "overview" | "squad" | "finances" | "history" | "academy";

function formatBudget(amount: number): string {
  if (amount >= 1_000_000) {
    return `€${(amount / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  return `€${amount.toLocaleString()}`;
}

function renderStars(count: number): string {
  const clamped = Math.max(1, Math.min(10, count));
  return "★".repeat(clamped) + "☆".repeat(10 - clamped);
}

function JerseyIcon({ color }: { color: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className="h-11 w-11"
      aria-hidden="true"
    >
      <path
        d="M20 10 L26 14 C29 16 35 16 38 14 L44 10 L56 18 L51 30 L44 27 L44 54 L20 54 L20 27 L13 30 L8 18 Z"
        fill={color}
        stroke="#2b3441"
        strokeWidth="2.5"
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
  const [players, setPlayers] = useState<PlayerSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedLeague, setSelectedLeague] = useState("All");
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
        if (rows.length > 0) setSelectedId(rows[0].id);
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

  const leagues = useMemo(() => {
    const unique = Array.from(new Set(teams.map((item) => item.league)));
    return ["All", ...unique];
  }, [teams]);

  const filteredTeams = useMemo(() => {
    return teams.filter((team) => {
      const matchesLeague =
        selectedLeague === "All" || team.league === selectedLeague;
      const matchesSearch = team.club_name
        .toLowerCase()
        .includes(search.toLowerCase());
      return matchesLeague && matchesSearch;
    });
  }, [teams, selectedLeague, search]);

  const selectedTeam =
    teams.find((item) => item.id === selectedId) ?? filteredTeams[0] ?? null;

  useEffect(() => {
    if (!selectedTeam || !window.matchdayApi?.getPlayersByClub) return;
    let active = true;
    window.matchdayApi
      .getPlayersByClub(selectedTeam.id)
      .then((rows) => {
        if (active) setPlayers(rows as PlayerSummary[]);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [selectedTeam?.id]);

  const avgAge = useMemo(() => {
    if (players.length === 0) return "25.4";
    const total = players.reduce((s, p) => s + p.age, 0);
    return (total / players.length).toFixed(1);
  }, [players]);

  const totalWeeklyWage = useMemo(() => {
    if (players.length === 0) return 1_850_000;
    return players.reduce((s, p) => s + p.wage, 0);
  }, [players]);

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

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-canvas text-ink">
      <div className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[370px_1fr]">
        {/* Left Column: Choose Team */}
        <aside className="flex flex-col overflow-hidden border-b border-hairline bg-surface p-4 lg:border-r lg:border-b-0">
          <div className="mb-3 flex items-center justify-between">
            <h1 className="text-lg font-extrabold text-ink">{t.chooseTeam}</h1>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowBudgetInList((v) => !v)}
                className="cursor-pointer rounded-menu border border-hairline bg-elevated px-2.5 py-1.5 text-[11px] font-semibold text-ink-muted transition hover:border-accent hover:text-ink"
              >
                {showBudgetInList ? "OVR" : "Budget"}
              </button>
              <button
                type="button"
                onClick={handleRandomTeam}
                className="cursor-pointer rounded-menu border border-hairline bg-elevated px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-accent"
              >
                {t.randomTeam} ⇄
              </button>
            </div>
          </div>

          <div className="mb-3 grid grid-cols-[1fr_1fr] gap-2">
            <CustomSelect
              value={selectedLeague}
              options={leagues.map((lg) => ({
                value: lg,
                label: lg === "All" ? t.allLeagues : lg,
              }))}
              onChange={setSelectedLeague}
              className="w-full"
              menuWidthClass="w-full"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="rounded-menu border border-hairline bg-elevated px-2.5 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-[1fr_auto_auto] gap-3 border-b border-hairline px-2 pb-1.5 text-[11px] font-semibold text-ink-muted">
            <span>{t.teamCol}</span>
            <span>{t.boardExpectation}</span>
            <span>{showBudgetInList ? "Budget" : "OVR"}</span>
          </div>

          <div className="flex-1 overflow-y-auto py-1">
            {loading && (
              <p className="py-6 text-center text-xs text-ink-muted">{t.loading}</p>
            )}
            {error && (
              <p className="rounded-menu border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200">
                {error}
              </p>
            )}
            {!loading &&
              !error &&
              filteredTeams.map((team) => {
                const active = selectedTeam?.id === team.id;
                return (
                  <button
                    key={team.id}
                    type="button"
                    onClick={() => setSelectedId(team.id)}
                    className={`grid w-full cursor-pointer grid-cols-[auto_auto_1fr_auto_auto] items-center gap-2 rounded-menu px-2 py-2 text-left text-xs transition ${
                      active
                        ? "bg-elevated text-ink ring-1 ring-accent-bright"
                        : "text-ink-muted hover:bg-elevated/60 hover:text-ink"
                    }`}
                  >
                    <span
                      className={`h-3 w-3 rounded-full border ${
                        active
                          ? "border-accent-bright bg-accent-bright"
                          : "border-hairline"
                      }`}
                    />
                    <span className="flex h-6 w-6 items-center justify-center overflow-hidden rounded border border-hairline bg-canvas text-[9px] font-extrabold text-accent-bright">
                      {team.logo_image ? (
                        <img
                          src={team.logo_image}
                          alt={team.club_name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        team.shortname
                      )}
                    </span>
                    <span className="truncate font-semibold text-ink">
                      {team.club_name}
                    </span>
                    <span className="text-[10px] text-ink-muted">
                      {tr(team.board_expectation ?? "Mid-table")}
                    </span>
                    <span className="tabular w-10 text-right text-[11px] font-bold text-accent-bright">
                      {showBudgetInList ? formatBudget(team.transfer_budget) : team.ovr}
                    </span>
                  </button>
                );
              })}
          </div>

          <div className="mt-3 border-t border-hairline pt-3">
            <button
              type="button"
              onClick={onBack}
              className="cursor-pointer rounded-menu border border-hairline bg-elevated px-5 py-2.5 text-sm font-semibold text-ink transition hover:border-accent"
            >
              ‹ {t.back}
            </button>
          </div>
        </aside>

        {/* Right Column: Club Detail + Sub-Tabs */}
        <main className="overflow-y-auto p-5 sm:p-6">
          {selectedTeam && (
            <div className="flex flex-col gap-5">
              {/* Header */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline pb-4">
                <div className="flex items-center gap-4">
                  <label
                    title="Upload club logo"
                    className="flex h-14 w-14 cursor-pointer items-center justify-center overflow-hidden rounded-menu border border-hairline bg-surface text-base font-extrabold text-accent-bright transition hover:border-accent"
                  >
                    {selectedTeam.logo_image ? (
                      <img
                        src={selectedTeam.logo_image}
                        alt={selectedTeam.club_name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      selectedTeam.shortname
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleImageUpload(
                          selectedTeam.id,
                          "logo_image",
                          e.target.files?.[0]
                        )
                      }
                    />
                  </label>
                  <div>
                    <h2 className="text-2xl font-extrabold text-ink">
                      {selectedTeam.club_name}
                    </h2>
                    <p className="text-xs text-ink-muted">
                      {tr(selectedTeam.prediction ?? `${selectedTeam.ovr} ${t.ovr}`)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-6 text-xs">
                  <div>
                    <span className="block text-[10px] text-ink-muted">{t.nation}</span>
                    <span className="font-bold text-ink">{tr(selectedTeam.country)}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-ink-muted">{t.based}</span>
                    <span className="font-bold text-ink">
                      {selectedTeam.based_city ?? "—"}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-ink-muted">{t.reputation}</span>
                    <span className="font-bold text-accent-bright">
                      {tr(selectedTeam.reputation_label ?? "National")}
                    </span>
                  </div>
                </div>
              </div>

              {/* KPI Strip */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-menu border border-hairline bg-surface p-3">
                  <span className="block text-[10px] text-ink-muted">
                    {isId ? "OVR Skuad" : "Squad OVR"}
                  </span>
                  <span className="tabular text-lg font-extrabold text-accent-bright">
                    {selectedTeam.ovr}
                  </span>
                </div>
                <div className="rounded-menu border border-hairline bg-surface p-3">
                  <span className="block text-[10px] text-ink-muted">
                    {t.transferBudget}
                  </span>
                  <span className="tabular text-lg font-extrabold text-ink">
                    {formatBudget(selectedTeam.transfer_budget)}
                  </span>
                </div>
                <div className="rounded-menu border border-hairline bg-surface p-3">
                  <span className="block text-[10px] text-ink-muted">
                    {isId ? "Tagihan Gaji/Mgg" : "Weekly Wage"}
                  </span>
                  <span className="tabular text-lg font-extrabold text-ink">
                    {formatBudget(totalWeeklyWage)}
                  </span>
                </div>
                <div className="rounded-menu border border-hairline bg-surface p-3">
                  <span className="block text-[10px] text-ink-muted">
                    {isId ? "Rata-rata Usia" : "Avg Age"}
                  </span>
                  <span className="tabular text-lg font-extrabold text-ink">
                    {avgAge}
                  </span>
                </div>
              </div>

              {/* Sub-Tabs */}
              <div className="flex flex-wrap gap-1.5 border-b border-hairline pb-3">
                {subTabs.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setDetailTab(tab.key)}
                    className={`cursor-pointer rounded-menu border px-3.5 py-1.5 text-xs font-semibold transition ${
                      detailTab === tab.key
                        ? "border-accent bg-accent text-white"
                        : "border-hairline bg-surface text-ink-muted hover:border-accent hover:text-ink"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Tab 1: Overview */}
              {detailTab === "overview" && (
                <div className="flex flex-col gap-5">
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <div className="flex flex-col gap-4">
                      <div className="flex gap-8 text-xs">
                        <div>
                          <span className="block text-[10px] text-ink-muted">{t.founded}</span>
                          <span className="tabular font-bold text-ink">
                            {selectedTeam.founded && selectedTeam.founded > 0
                              ? selectedTeam.founded
                              : "—"}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] text-ink-muted">{t.nickname}</span>
                          <span className="font-bold text-ink">
                            {selectedTeam.nickname ?? "—"}
                          </span>
                        </div>
                      </div>

                      <div>
                        <span className="mb-2 block text-[11px] font-semibold text-ink-muted">
                          {t.kits}
                        </span>
                        <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                          {(
                            [
                              {
                                field: "kit_home_image",
                                label: t.home,
                                color: selectedTeam.kit_home_style,
                                image: selectedTeam.kit_home_image,
                              },
                              {
                                field: "kit_away_image",
                                label: t.away,
                                color: selectedTeam.kit_away_style,
                                image: selectedTeam.kit_away_image,
                              },
                              {
                                field: "kit_third_image",
                                label: t.third,
                                color: selectedTeam.kit_third_style ?? "#1f2630",
                                image: selectedTeam.kit_third_image,
                              },
                            ] as const
                          ).map((kit) => (
                            <label
                              key={kit.field}
                              title={`Upload ${kit.label} kit`}
                              className="flex cursor-pointer flex-col items-center gap-1.5 rounded-menu border border-hairline bg-surface p-2.5 transition hover:border-accent"
                            >
                              {kit.image ? (
                                <img
                                  src={kit.image}
                                  alt={`${selectedTeam.club_name} ${kit.label}`}
                                  className="h-11 w-11 object-contain"
                                />
                              ) : (
                                <JerseyIcon color={kit.color} />
                              )}
                              <span className="block font-bold text-ink">
                                {kit.label}
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) =>
                                  handleImageUpload(
                                    selectedTeam.id,
                                    kit.field,
                                    e.target.files?.[0]
                                  )
                                }
                              />
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-3 text-xs">
                      <div className="rounded-menu border border-hairline bg-surface p-3.5">
                        <span className="mb-1.5 block text-[11px] font-semibold text-ink-muted">
                          {t.boardCulture}
                        </span>
                        <ul className="space-y-1 text-ink">
                          {((t.tiers.board_culture as Record<string, string>)[
                            selectedTeam.board_culture ?? "med"
                          ] ?? "Play entertaining football")
                            .split("|")
                            .map((item) => (
                              <li key={item.trim()}>• {item.trim()}</li>
                            ))}
                        </ul>
                      </div>

                      <div className="rounded-menu border border-hairline bg-surface p-3.5">
                        <span className="mb-1.5 block text-[11px] font-semibold text-ink-muted">
                          {t.supporterCulture}
                        </span>
                        <ul className="space-y-1 text-ink">
                          {((t.tiers.supporter_culture as Record<string, string>)[
                            selectedTeam.supporter_culture ?? "med"
                          ] ?? "Play attacking football")
                            .split("|")
                            .map((item) => (
                              <li key={item.trim()}>• {item.trim()}</li>
                            ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  {/* 3-Column Facility Star Ratings */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-menu border border-hairline bg-surface p-3.5 text-xs">
                      <span className="block text-[10px] text-ink-muted">
                        {t.stadium}
                      </span>
                      <span className="block truncate font-bold text-ink">
                        {selectedTeam.stadium_name}
                      </span>
                      <span className="block text-[10px] text-ink-muted">
                        {selectedTeam.stadium_capacity ?? ""}
                      </span>
                    </div>

                    {[
                      {
                        label: t.trainingFacilities,
                        stars: Number(selectedTeam.training_facilities ?? 7),
                      },
                      {
                        label: t.youthFacilities,
                        stars: Number(selectedTeam.youth_facilities ?? 7),
                      },
                    ].map((fac) => (
                      <div
                        key={fac.label}
                        className="rounded-menu border border-hairline bg-surface p-3.5 text-xs"
                      >
                        <div className="mb-1 flex justify-between">
                          <span className="text-[10px] text-ink-muted">{fac.label}</span>
                          <span className="tabular text-[10px] font-bold text-accent-bright">
                            {fac.stars}/10
                          </span>
                        </div>
                        <span className="block text-sm tracking-tight text-amber-300">
                          {renderStars(fac.stars)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                    <div className="rounded-menu border border-hairline bg-surface p-3.5">
                      <span className="block text-[10px] text-ink-muted">
                        {t.cupCompetitions}
                      </span>
                      <span className="font-semibold text-ink">
                        {selectedTeam.cup_competitions ?? "FA Cup | Carabao Cup"}
                      </span>
                    </div>
                    <div className="rounded-menu border border-hairline bg-surface p-3.5">
                      <span className="block text-[10px] text-ink-muted">
                        {t.notableRivals}
                      </span>
                      <span className="font-semibold text-ink">
                        {selectedTeam.notable_rivals ?? "—"}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 2: Squad & Tactics */}
              {detailTab === "squad" && (
                <div className="flex flex-col gap-4 text-xs">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <div className="rounded-menu border border-hairline bg-surface p-3.5">
                      <span className="block text-[10px] text-ink-muted">
                        {isId ? "Formasi Default" : "Default Formation"}
                      </span>
                      <span className="tabular text-sm font-extrabold text-accent-bright">
                        4-2-3-1
                      </span>
                    </div>
                    <div className="rounded-menu border border-hairline bg-surface p-3.5">
                      <span className="block text-[10px] text-ink-muted">
                        {isId ? "Total Pemain" : "Squad Size"}
                      </span>
                      <span className="tabular text-sm font-extrabold text-ink">
                        {players.length}
                      </span>
                    </div>
                    <div className="rounded-menu border border-hairline bg-surface p-3.5">
                      <span className="block text-[10px] text-ink-muted">
                        {isId ? "Cedera / Pinjaman" : "Injured / Loan"}
                      </span>
                      <span className="tabular text-sm font-extrabold text-ink">
                        1 / 2
                      </span>
                    </div>
                  </div>

                  <div className="rounded-menu border border-hairline bg-surface p-4">
                    <h3 className="mb-3 font-bold text-accent-bright">
                      {isId ? "Pemain Kunci (Top 5)" : "Key Players (Top 5)"}
                    </h3>
                    <div className="flex flex-col gap-2">
                      {players.slice(0, 5).map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between rounded-menu border border-hairline bg-elevated px-3 py-2"
                        >
                          <div>
                            <span className="font-bold text-ink">{p.name}</span>
                            <span className="ml-2 text-[11px] text-ink-muted">
                              {p.position} · {p.age}y
                            </span>
                          </div>
                          <span className="tabular font-extrabold text-accent-bright">
                            {p.ovr} OVR
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 3: Finances */}
              {detailTab === "finances" && (
                <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                  <div className="rounded-menu border border-hairline bg-surface p-4">
                    <span className="block text-[10px] text-ink-muted">
                      {t.transferBudget}
                    </span>
                    <span className="tabular text-lg font-extrabold text-accent-bright">
                      {formatBudget(selectedTeam.transfer_budget)}
                    </span>
                  </div>
                  <div className="rounded-menu border border-hairline bg-surface p-4">
                    <span className="block text-[10px] text-ink-muted">
                      {isId ? "Status Keuangan" : "Financial Status"}
                    </span>
                    <span className="text-lg font-extrabold text-ink">
                      {tr(selectedTeam.finances ?? "Secure")}
                    </span>
                  </div>
                  <div className="rounded-menu border border-hairline bg-surface p-4">
                    <span className="block text-[10px] text-ink-muted">
                      {isId ? "Status FFP / PSR" : "FFP / PSR Status"}
                    </span>
                    <span className="font-bold text-ink">Compliant (+€24M headroom)</span>
                  </div>
                  <div className="rounded-menu border border-hairline bg-surface p-4">
                    <span className="block text-[10px] text-ink-muted">
                      {isId ? "Sponsor Utama" : "Main Sponsor"}
                    </span>
                    <span className="font-bold text-ink">Until June 2028</span>
                  </div>
                </div>
              )}

              {/* Tab 4: History & Rivals */}
              {detailTab === "history" && (
                <div className="flex flex-col gap-3 text-xs">
                  <div className="rounded-menu border border-hairline bg-surface p-4">
                    <span className="block text-[10px] text-ink-muted">
                      {t.notableRivals}
                    </span>
                    <span className="text-sm font-bold text-ink">
                      {selectedTeam.notable_rivals ?? "—"}
                    </span>
                  </div>
                  <div className="rounded-menu border border-hairline bg-surface p-4">
                    <span className="block text-[10px] text-ink-muted">
                      {isId ? "Prediksi Musim Ini" : "Season Prediction"}
                    </span>
                    <span className="font-bold text-accent-bright">
                      {tr(selectedTeam.prediction ?? "Mid-table")}
                    </span>
                  </div>
                </div>
              )}

              {/* Tab 5: Academy & Staff */}
              {detailTab === "academy" && (
                <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                  <div className="rounded-menu border border-hairline bg-surface p-4">
                    <span className="block text-[10px] text-ink-muted">
                      {t.youthFacilities}
                    </span>
                    <span className="text-sm text-amber-300">
                      {renderStars(Number(selectedTeam.youth_facilities ?? 7))}
                    </span>
                  </div>
                  <div className="rounded-menu border border-hairline bg-surface p-4">
                    <span className="block text-[10px] text-ink-muted">
                      {isId ? "Jaringan Scouting" : "Scouting Network"}
                    </span>
                    <span className="font-bold text-accent-bright">
                      Europe &amp; South America
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Footer: Start Date + Confirm */}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline bg-surface px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="text-xs text-ink-muted">{t.selected}</span>
          <span className="text-sm font-bold text-accent-bright">
            {selectedTeam ? selectedTeam.club_name : "—"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-medium text-ink-muted">{t.startDate}</span>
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
            className="cursor-pointer rounded-menu border border-accent bg-accent px-6 py-2.5 text-sm font-bold text-white transition hover:border-accent-bright hover:bg-accent-bright disabled:cursor-not-allowed disabled:opacity-40"
          >
            {t.confirmButton}
          </button>
        </div>
      </footer>
    </div>
  );
}
