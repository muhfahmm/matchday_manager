import { useEffect, useMemo, useState } from "react";
import {
  CAREER_STORAGE_READY_EVENT,
  careerStorage,
} from "../../careerStorage.ts";
import { useTranslation } from "../../../../i18n/useTranslation";
import { CustomSelect } from "../../../../components/CustomSelect";
import type { TeamOption } from "../../../2team-picker/TeamPickerScreen";
import type { FixtureItem } from "../fixtures/fixturesData";
import { getLeagueStandings } from "../standings/shared/standingsData";
import {
  createCareerSeasonRecord,
  loadCareerSeasonRecords,
  type CareerSeasonRecord,
  CAREER_SEASON_RECORDS_UPDATED_EVENT,
} from "../my_career/careerRecords";
import {
  createFreeAgentManagers,
  EMPTY_MANAGER_MARKET_STATE,
  getApplicationOfferDecision,
  getJobSecurityByClub,
  getManagerApplicationStatus,
  getManagerMarketClubId,
  getManagerReputation,
  getMinimumManagerReputation,
  loadManagerMarketState,
  MANAGER_MARKET_UPDATED_EVENT,
  saveManagerMarketState,
  type FreeAgentManager,
  type ManagerApplicationStatus,
  type ManagerMarketState,
} from "./managerMarketLogic";

type MarketTab = "jobs" | "freeAgents" | "applications" | "moves";
type ClubRoleFilter = "all" | "club" | "national";

interface ManagerMarketViewProps {
  saveId: string;
  seasonYear: number;
  currentDate: string;
  careerTeams: TeamOption[];
  allLeagueTeams: TeamOption[];
  currentTeam?: TeamOption | null;
  fixtures: FixtureItem[];
}

const selectClass =
  "min-w-[8.5rem] flex-1 rounded-menu border border-hairline bg-elevated px-2.5 py-2 text-xs text-ink";

const STATUS_STYLES: Record<ManagerApplicationStatus, string> = {
  applied: "border-sky-500/30 bg-sky-500/10 text-sky-200",
  interview: "border-amber-500/30 bg-amber-500/10 text-amber-200",
  offer: "border-emerald-500/30 bg-emerald-500/10 text-emerald-200",
  declined: "border-zinc-500/30 bg-zinc-500/10 text-zinc-300",
};

function nextReviewDate(
  currentDate: string,
  fixtures: FixtureItem[]
): string {
  const nextLeagueFixture = fixtures
    .filter(
      (fixture) =>
        fixture.comp === "league" &&
        fixture.date > currentDate &&
        fixture.status !== "played"
    )
    .sort((first, second) => first.date.localeCompare(second.date))[0];
  if (nextLeagueFixture) return nextLeagueFixture.date;
  const [year, month, day] = currentDate.split("-").map(Number);
  const nextDate = new Date(Date.UTC(year, month - 1, day + 7));
  return `${nextDate.getUTCFullYear()}-${String(
    nextDate.getUTCMonth() + 1
  ).padStart(2, "0")}-${String(nextDate.getUTCDate()).padStart(2, "0")}`;
}

function elapsedDays(firstDate: string, lastDate: string): number {
  const first = new Date(`${firstDate}T00:00:00Z`).getTime();
  const last = new Date(`${lastDate}T00:00:00Z`).getTime();
  return Math.floor((last - first) / 86_400_000);
}

function getLocalizedExpectation(
  expectation: string | undefined,
  t: Record<string, string>
): string {
  const value = expectation?.toLowerCase() ?? "";
  if (/win|champion|title/.test(value)) {
    return t.marketExpectationTitle ?? expectation ?? t.marketNotSet ?? "Not set";
  }
  if (/top.?four|top.?4|continental/.test(value)) {
    return t.marketExpectationTopFour ?? expectation ?? t.marketNotSet ?? "Not set";
  }
  if (/promotion|promote/.test(value)) {
    return t.marketExpectationPromotion ?? expectation ?? t.marketNotSet ?? "Not set";
  }
  if (/avoid relegation|survival|stay up/.test(value)) {
    return t.marketExpectationSurvival ?? expectation ?? t.marketNotSet ?? "Not set";
  }
  if (/mid.?table|middle/.test(value)) {
    return t.marketExpectationMidTable ?? expectation ?? t.marketNotSet ?? "Not set";
  }
  if (/top half/.test(value)) {
    return t.marketExpectationTopHalf ?? expectation ?? t.marketNotSet ?? "Not set";
  }
  return expectation || t.marketNotSet || "Not set";
}

function getReputationLevel(team: TeamOption): string {
  const label = (team.reputation_label ?? "").toLowerCase();
  if (/world|global/.test(label)) return "global";
  if (/continental|international/.test(label)) return "continental";
  if (/national/.test(label)) return "national";
  if (/regional/.test(label)) return "regional";
  if (/local/.test(label)) return "local";
  if (team.tier <= 1) return "continental";
  if (team.tier <= 3) return "national";
  if (team.tier <= 5) return "regional";
  return "local";
}

function getReputationLabel(
  team: TeamOption,
  t: Record<string, string>
): string {
  const labels: Record<string, string> = {
    global: t.marketRepGlobal ?? "Global",
    continental: t.marketRepContinental ?? "Continental",
    national: t.marketRepNational ?? "National",
    regional: t.marketRepRegional ?? "Regional",
    local: t.marketRepLocal ?? "Local",
  };
  return labels[getReputationLevel(team)];
}

function getManagerApplicationStatusLabel(
  status: ManagerApplicationStatus,
  t: Record<string, string>
): string {
  const labels: Record<ManagerApplicationStatus, string> = {
    applied: t.marketStatusApplied ?? "Application sent",
    interview: t.marketStatusInterview ?? "Interview",
    offer: t.marketStatusOffer ?? "Offer received",
    declined: t.marketStatusDeclined ?? "Unsuccessful",
  };
  return labels[status];
}

function getWageEstimate(team: TeamOption): number {
  return Math.max(1000, Math.round((team.transfer_budget * 0.02) / 52));
}

function formatCompactNumber(value: number): string {
  return new Intl.NumberFormat(undefined, {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function mergeMarketClubs(
  careerTeams: TeamOption[],
  allLeagueTeams: TeamOption[]
): TeamOption[] {
  const clubs = new Map<string, TeamOption>();
  for (const club of allLeagueTeams) {
    clubs.set(getManagerMarketClubId(club), club);
  }
  for (const club of careerTeams) {
    clubs.set(getManagerMarketClubId(club), {
      ...clubs.get(getManagerMarketClubId(club)),
      ...club,
    });
  }
  return Array.from(clubs.values()).sort(
    (first, second) =>
      first.country.localeCompare(second.country) ||
      first.league.localeCompare(second.league) ||
      first.club_name.localeCompare(second.club_name)
  );
}

function getCurrentCareerRecord(
  currentTeam: TeamOption | null | undefined,
  seasonYear: number,
  fixtures: FixtureItem[]
): CareerSeasonRecord {
  return createCareerSeasonRecord({
    seasonYear,
    clubName: currentTeam?.club_name ?? "",
    country: currentTeam?.country ?? "",
    league: currentTeam?.league ?? "",
    fixtures,
    leagueChampion: false,
  });
}

function getAgents(clubs: TeamOption[]): FreeAgentManager[] {
  return createFreeAgentManagers(clubs);
}

function ShortlistButton({
  active,
  disabled,
  label,
  onClick,
}: {
  active: boolean;
  disabled?: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={`grid h-8 w-8 shrink-0 place-items-center rounded border text-sm transition disabled:opacity-50 ${
        active
          ? "border-accent/50 bg-accent/10 text-accent-bright"
          : "border-hairline text-ink-muted hover:text-ink"
      }`}
    >
      {active ? "★" : "☆"}
    </button>
  );
}

function EmptyPanel({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-menu border border-dashed border-hairline px-5 py-8 text-center">
      <p className="text-sm font-bold text-ink">{title}</p>
      {children}
    </div>
  );
}

export function ManagerMarketView({
  saveId,
  seasonYear,
  currentDate,
  careerTeams,
  allLeagueTeams,
  currentTeam,
  fixtures,
}: ManagerMarketViewProps) {
  const t = useTranslation("career-hub") as unknown as Record<string, string>;
  const [activeTab, setActiveTab] = useState<MarketTab>("jobs");
  const [marketState, setMarketState] = useState<ManagerMarketState>(
    EMPTY_MANAGER_MARKET_STATE
  );
  const [history, setHistory] = useState<CareerSeasonRecord[]>([]);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [marketLoading, setMarketLoading] = useState(true);
  const [countryFilter, setCountryFilter] = useState("all");
  const [leagueFilter, setLeagueFilter] = useState("all");
  const [tierFilter, setTierFilter] = useState("all");
  const [reputationFilter, setReputationFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState<ClubRoleFilter>("all");
  const [showLockedJobs, setShowLockedJobs] = useState(false);
  const [showShortlistedOnly, setShowShortlistedOnly] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const clubs = useMemo(
    () => mergeMarketClubs(careerTeams, allLeagueTeams),
    [allLeagueTeams, careerTeams]
  );
  const securityByClub = useMemo(
    () =>
      getJobSecurityByClub(clubs, fixtures, (clubNames, leagueName) =>
        getLeagueStandings(clubNames, leagueName)
      ),
    [clubs, fixtures]
  );
  const currentRecord = useMemo(
    () => getCurrentCareerRecord(currentTeam, seasonYear, fixtures),
    [currentTeam, fixtures, seasonYear]
  );
  const managerReputation = getManagerReputation(
    history,
    currentRecord,
    currentTeam?.ovr ?? 50
  );
  const agents = useMemo(() => getAgents(clubs), [clubs]);
  const nextReview = nextReviewDate(currentDate, fixtures);
  const meetingElapsedDays = marketState.boardMeetingRequestedAt
    ? elapsedDays(marketState.boardMeetingRequestedAt, currentDate)
    : Number.POSITIVE_INFINITY;
  const boardMeetingPending =
    meetingElapsedDays >= 0 && meetingElapsedDays < 7;

  useEffect(() => {
    let active = true;
    const refreshMarket = () => {
      try {
        setMarketState(loadManagerMarketState(careerStorage, saveId));
        setStorageError(null);
      } catch (error) {
        console.error("Could not load manager market state.", error);
        setStorageError(
          error instanceof Error ? error.message : String(error)
        );
      }
    };
    const refreshHistory = () => {
      try {
        setHistory(loadCareerSeasonRecords(careerStorage, saveId));
      } catch (error) {
        console.error("Could not load manager reputation history.", error);
        if (active) {
          setStorageError(
            error instanceof Error ? error.message : String(error)
          );
        }
      }
    };
    refreshMarket();
    refreshHistory();
    setMarketLoading(false);
    window.addEventListener(MANAGER_MARKET_UPDATED_EVENT, refreshMarket);
    window.addEventListener(CAREER_SEASON_RECORDS_UPDATED_EVENT, refreshHistory);
    window.addEventListener(CAREER_STORAGE_READY_EVENT, refreshMarket);
    window.addEventListener(CAREER_STORAGE_READY_EVENT, refreshHistory);
    return () => {
      active = false;
      window.removeEventListener(MANAGER_MARKET_UPDATED_EVENT, refreshMarket);
      window.removeEventListener(CAREER_STORAGE_READY_EVENT, refreshMarket);
      window.removeEventListener(CAREER_STORAGE_READY_EVENT, refreshHistory);
      window.removeEventListener(
        CAREER_SEASON_RECORDS_UPDATED_EVENT,
        refreshHistory
      );
    };
  }, [saveId]);

  const saveState = (next: ManagerMarketState) => {
    try {
      saveManagerMarketState(careerStorage, saveId, next);
      setMarketState(next);
      setStorageError(null);
      setActionMessage(null);
    } catch (error) {
      console.error("Could not save manager market action.", error);
      setStorageError(
        error instanceof Error ? error.message : String(error)
      );
    }
  };
  const toggleClubShortlist = (clubId: string) => {
    const shortlisted = marketState.shortlistedClubIds.includes(clubId);
    saveState({
      ...marketState,
      shortlistedClubIds: shortlisted
        ? marketState.shortlistedClubIds.filter((id) => id !== clubId)
        : [...marketState.shortlistedClubIds, clubId],
    });
  };
  const toggleManagerShortlist = (managerId: string) => {
    const shortlisted = marketState.shortlistedManagerIds.includes(managerId);
    saveState({
      ...marketState,
      shortlistedManagerIds: shortlisted
        ? marketState.shortlistedManagerIds.filter((id) => id !== managerId)
        : [...marketState.shortlistedManagerIds, managerId],
    });
  };
  const applyForJob = (club: TeamOption) => {
    const clubId = getManagerMarketClubId(club);
    const minimumReputation = getMinimumManagerReputation(club.tier);
    const security = securityByClub.get(clubId);
    if (managerReputation < minimumReputation) return;
    const application: ManagerMarketState["applications"][number] = {
      clubId,
      clubName: club.club_name,
      country: club.country,
      league: club.league,
      appliedAt: currentDate,
      seasonYear,
      minimumReputation,
      offerWillBeMade: getApplicationOfferDecision(
        saveId,
        clubId,
        managerReputation,
        minimumReputation,
        security?.pressure ?? 0
      ),
    };
    saveState({
      ...marketState,
      applications: [
        ...marketState.applications.filter(
          (existing) =>
            existing.clubId !== clubId ||
            getManagerApplicationStatus(existing, currentDate) === "applied" ||
            getManagerApplicationStatus(existing, currentDate) === "interview"
        ),
        application,
      ],
    });
    setActionMessage(
      (t.marketApplicationSent ?? "Application sent to {club}.").replace(
        "{club}",
        club.club_name
      )
    );
  };
  const approachManager = (agent: FreeAgentManager) => {
    if (marketState.approachedManagerIds.includes(agent.id)) return;
    saveState({
      ...marketState,
      approachedManagerIds: [
        ...marketState.approachedManagerIds,
        agent.id,
      ],
    });
    setActionMessage(
      (t.marketApproachSent ?? "Approach sent to {name}.").replace(
        "{name}",
        agent.name
      )
    );
  };
  const requestBoardMeeting = () => {
    if (boardMeetingPending) return;
    saveState({
      ...marketState,
      boardMeetingRequestedAt: currentDate,
    });
    setActionMessage(
      t.marketBoardMeetingSent ??
        "Board meeting requested. The board will respond after its next review."
    );
  };

  const countries = useMemo(
    () => Array.from(new Set(clubs.map((club) => club.country))).sort(),
    [clubs]
  );
  const leagues = useMemo(
    () =>
      Array.from(
        new Set(
          clubs
            .filter(
              (club) =>
                countryFilter === "all" || club.country === countryFilter
            )
            .map((club) => club.league)
        )
      ).sort(),
    [clubs, countryFilter]
  );
  const currentClubId = currentTeam
    ? getManagerMarketClubId(currentTeam)
    : "";
  const openJobs = useMemo(
    () =>
      clubs
        .filter((club) => {
          const id = getManagerMarketClubId(club);
          const security = securityByClub.get(id);
          if (id === currentClubId || !security?.isVacant) return false;
          if (roleFilter === "national") return false;
          if (countryFilter !== "all" && club.country !== countryFilter) {
            return false;
          }
          if (leagueFilter !== "all" && club.league !== leagueFilter) {
            return false;
          }
          if (
            tierFilter !== "all" &&
            (tierFilter === "4+" ? club.tier < 4 : club.tier !== Number(tierFilter))
          ) {
            return false;
          }
          if (
            reputationFilter !== "all" &&
            getReputationLevel(club) !== reputationFilter
          ) {
            return false;
          }
          if (
            showShortlistedOnly &&
            !marketState.shortlistedClubIds.includes(id)
          ) {
            return false;
          }
          if (
            !showLockedJobs &&
            managerReputation < getMinimumManagerReputation(club.tier)
          ) {
            return false;
          }
          return true;
        })
        .sort((first, second) => {
          const firstSecurity =
            securityByClub.get(getManagerMarketClubId(first))?.pressure ?? 0;
          const secondSecurity =
            securityByClub.get(getManagerMarketClubId(second))?.pressure ?? 0;
          return (
            secondSecurity - firstSecurity ||
            first.tier - second.tier ||
            second.ovr - first.ovr
          );
        }),
    [
      clubs,
      countryFilter,
      currentClubId,
      leagueFilter,
      managerReputation,
      marketState.shortlistedClubIds,
      reputationFilter,
      roleFilter,
      securityByClub,
      showLockedJobs,
      showShortlistedOnly,
      tierFilter,
    ]
  );
  const hotSeats = useMemo(
    () =>
      clubs
        .filter((club) => {
          const security = securityByClub.get(getManagerMarketClubId(club));
          return (
            getManagerMarketClubId(club) !== currentClubId &&
            security?.isHotSeat
          );
        })
        .sort(
          (first, second) =>
            (securityByClub.get(getManagerMarketClubId(second))?.pressure ?? 0) -
            (securityByClub.get(getManagerMarketClubId(first))?.pressure ?? 0)
        )
        .slice(0, 4),
    [clubs, currentClubId, securityByClub]
  );
  const applications = [...marketState.applications].sort(
    (first, second) => second.appliedAt.localeCompare(first.appliedAt)
  );
  const filteredAgents = agents.filter(
    (agent) =>
      roleFilter !== "national" &&
      (reputationFilter === "all" ||
        (reputationFilter === "global" && agent.reputation >= 85) ||
        (reputationFilter === "continental" &&
          agent.reputation >= 70 &&
          agent.reputation < 85) ||
        (reputationFilter === "national" &&
          agent.reputation >= 55 &&
          agent.reputation < 70) ||
        (reputationFilter === "regional" &&
          agent.reputation >= 40 &&
          agent.reputation < 55) ||
        (reputationFilter === "local" && agent.reputation < 40))
  );
  const tabs: { id: MarketTab; label: string; count?: number }[] = [
    { id: "jobs", label: t.marketOpenJobs ?? "Open Jobs", count: openJobs.length },
    {
      id: "freeAgents",
      label: t.marketFreeAgents ?? "Free Agents",
      count: filteredAgents.length,
    },
    {
      id: "applications",
      label: t.marketMyApplications ?? "My Applications",
      count: applications.length,
    },
    { id: "moves", label: t.marketRecentMoves ?? "Recent Moves" },
  ];
  const reputationOptions: [string, string][] = [
    ["global", t.marketRepGlobal ?? "Global"],
    ["continental", t.marketRepContinental ?? "Continental"],
    ["national", t.marketRepNational ?? "National"],
    ["regional", t.marketRepRegional ?? "Regional"],
    ["local", t.marketRepLocal ?? "Local"],
  ];
  const reputationSelect = (
    <CustomSelect
      ariaLabel={t.marketReputationFilter ?? "Reputation"}
      value={reputationFilter}
      onChange={setReputationFilter}
      className="w-40"
      menuWidthClass="w-48"
      options={[
        { value: "all", label: t.marketAllReputations ?? "All reputations" },
        ...reputationOptions.map(([value, label]) => ({ value, label })),
      ]}
    />
  );

  const renderHotSeatRadar = () => {
    if (hotSeats.length === 0) return null;
    return (
      <section className="rounded-menu border border-hairline bg-elevated p-4">
        <h3 className="text-sm font-bold text-ink">
          {t.marketHotSeatTitle ?? "Hot Seat Radar"}
        </h3>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {hotSeats.map((club) => {
            const security = securityByClub.get(getManagerMarketClubId(club));
            const pressure = security?.pressure ?? 0;
            return (
              <article
                key={getManagerMarketClubId(club)}
                className="rounded-menu border border-amber-500/25 bg-amber-500/5 p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-ink">
                      {club.club_name}
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-ink-muted">
                      {club.league}
                    </div>
                  </div>
                  <span className="shrink-0 text-xs font-bold tabular text-amber-200">
                    {pressure}%
                  </span>
                </div>
                <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-hairline/60">
                  <div
                    className="h-full rounded-full bg-amber-400"
                    style={{ width: `${Math.min(100, pressure)}%` }}
                  />
                </div>
              </article>
            );
          })}
        </div>
      </section>
    );
  };

  return (
    <section className="flex h-full min-h-0 flex-col gap-3">
      <header className="flex flex-wrap items-center justify-between gap-4 px-1">
        <h2 className="text-base font-extrabold text-ink">
          {t.managerMarketTitle ?? "Manager Market"}
        </h2>
        <div className="flex items-center gap-3 rounded-menu border border-accent/30 bg-accent/5 px-4 py-2">
          <div>
            <div className="text-[11px] text-ink-muted">
              {t.marketYourReputation ?? "Your reputation"}
            </div>
            <div className="text-lg font-black leading-tight tabular text-accent-bright">
              {managerReputation}
              <span className="text-xs font-semibold text-ink-muted">/100</span>
            </div>
          </div>
          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-hairline/60">
            <div
              className="h-full rounded-full bg-accent-bright"
              style={{ width: `${Math.min(100, managerReputation)}%` }}
            />
          </div>
        </div>
      </header>

      {storageError && (
        <div
          role="alert"
          className="rounded-menu border border-red-500/40 bg-red-950/20 px-4 py-3 text-xs text-red-200"
        >
          {t.marketStorageError ?? "Manager market data could not be saved or loaded."}{" "}
          {storageError}
        </div>
      )}
      {actionMessage && (
        <div
          role="status"
          className="rounded-menu border border-accent/30 bg-accent/5 px-4 py-2.5 text-xs text-accent-bright"
        >
          {actionMessage}
        </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col rounded-menu border border-hairline bg-surface p-3 sm:p-4">
        <nav
          aria-label={t.marketTabsLabel ?? "Manager market sections"}
          className="flex gap-1 overflow-x-auto rounded-menu border border-hairline bg-elevated p-1"
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex min-h-9 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded px-3 text-xs font-bold transition ${
                activeTab === tab.id
                  ? "bg-accent text-canvas"
                  : "text-ink-muted hover:bg-surface hover:text-ink"
              }`}
            >
              {tab.label}
              {typeof tab.count === "number" && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] tabular ${
                    activeTab === tab.id ? "bg-canvas/20" : "bg-surface"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="min-h-0 flex-1 overflow-y-auto pt-4">
          {activeTab === "jobs" && (
            <div className="space-y-4">
              {/* Filters: one compact row */}
              <div className="flex flex-wrap items-center gap-2">
                <CustomSelect
                  ariaLabel={t.marketCountryFilter ?? "Country"}
                  value={countryFilter}
                  onChange={(value) => {
                    setCountryFilter(value);
                    setLeagueFilter("all");
                  }}
                  className="w-40"
                  menuWidthClass="w-48"
                  options={[
                    { value: "all", label: t.marketAllCountries ?? "All countries" },
                    ...countries.map((country) => ({ value: country, label: country })),
                  ]}
                />
                <CustomSelect
                  ariaLabel={t.marketLeagueFilter ?? "League"}
                  value={leagueFilter}
                  onChange={setLeagueFilter}
                  className="w-40"
                  menuWidthClass="w-48"
                  options={[
                    { value: "all", label: t.marketAllLeagues ?? "All leagues" },
                    ...leagues.map((league) => ({ value: league, label: league })),
                  ]}
                />
                <CustomSelect
                  ariaLabel={t.marketTierFilter ?? "Tier"}
                  value={tierFilter}
                  onChange={setTierFilter}
                  className="w-32"
                  menuWidthClass="w-36"
                  options={[
                    { value: "all", label: t.marketAllTiers ?? "All tiers" },
                    { value: "1", label: t.marketTierOne ?? "Tier 1" },
                    { value: "2", label: t.marketTierTwo ?? "Tier 2" },
                    { value: "3", label: t.marketTierThree ?? "Tier 3" },
                    { value: "4+", label: t.marketTierFourPlus ?? "Tier 4+" },
                  ]}
                />
                {reputationSelect}
                <CustomSelect
                  ariaLabel={t.marketRoleFilter ?? "Role"}
                  value={roleFilter}
                  onChange={(value) => setRoleFilter(value as ClubRoleFilter)}
                  className="w-36"
                  menuWidthClass="w-44"
                  options={[
                    { value: "all", label: t.marketAllRoles ?? "All roles" },
                    { value: "club", label: t.marketClubRole ?? "Club" },
                    { value: "national", label: t.marketNationalRole ?? "National team" },
                  ]}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex cursor-pointer items-center gap-2 text-xs text-ink-muted">
                  <input
                    type="checkbox"
                    checked={showLockedJobs}
                    onChange={(event) => setShowLockedJobs(event.target.checked)}
                    className="accent-[var(--color-accent)]"
                  />
                  {t.marketShowLocked ?? "Show locked jobs"}
                </label>
                <button
                  type="button"
                  aria-pressed={showShortlistedOnly}
                  onClick={() => setShowShortlistedOnly((value) => !value)}
                  className={`rounded border px-3 py-1.5 text-xs font-semibold transition ${
                    showShortlistedOnly
                      ? "border-accent bg-accent/10 text-accent-bright"
                      : "border-hairline text-ink-muted hover:text-ink"
                  }`}
                >
                  ★ {marketState.shortlistedClubIds.length}
                  <span className="ml-1.5">
                    {t.marketViewShortlisted ?? "Shortlisted"}
                  </span>
                </button>
              </div>

              {roleFilter === "national" ? (
                <EmptyPanel
                  title={
                    t.marketNoNationalJobs ??
                    "National-team vacancies are not available in this career database yet."
                  }
                />
              ) : marketLoading ? (
                <p className="px-1 text-sm text-ink-muted">
                  {t.marketLoading ?? "Loading manager market..."}
                </p>
              ) : openJobs.length === 0 ? (
                <EmptyPanel
                  title={
                    t.managerMarketEmpty ??
                    "No available managerial jobs at the moment."
                  }
                >
                  <p className="mt-1.5 text-xs text-ink-muted">
                    {(t.marketNextReview ?? "The next vacancy review is expected after {date}.").replace(
                      "{date}",
                      nextReview
                    )}
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      disabled={boardMeetingPending || marketLoading}
                      onClick={requestBoardMeeting}
                      className="rounded-menu border border-accent/40 px-3 py-2 text-xs font-bold text-accent-bright hover:bg-accent/10 disabled:opacity-50"
                    >
                      {boardMeetingPending
                        ? t.marketBoardMeetingPending ?? "Board meeting pending"
                        : marketState.boardMeetingRequestedAt
                          ? t.marketBoardMeetingAgain ?? "Request another board meeting"
                          : t.marketRequestBoardMeeting ?? "Request board meeting"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("freeAgents")}
                      className="rounded-menu border border-hairline px-3 py-2 text-xs font-bold text-ink-muted hover:text-ink"
                    >
                      {t.marketBrowseFreeAgents ?? "Browse free agents"}
                    </button>
                  </div>
                </EmptyPanel>
              ) : (
                <div className="grid gap-3 xl:grid-cols-2">
                  {openJobs.map((club) => {
                    const clubId = getManagerMarketClubId(club);
                    const minimumReputation =
                      getMinimumManagerReputation(club.tier);
                    const isLocked = managerReputation < minimumReputation;
                    const security = securityByClub.get(clubId);
                    const existingApplication = applications.find(
                      (application) => application.clubId === clubId
                    );
                    const applicationStatus = existingApplication
                      ? getManagerApplicationStatus(
                          existingApplication,
                          currentDate
                        )
                      : null;
                    const alreadyApplied =
                      applicationStatus !== null &&
                      applicationStatus !== "declined";
                    const shortlisted =
                      marketState.shortlistedClubIds.includes(clubId);
                    return (
                      <article
                        key={clubId}
                        className={`rounded-menu border border-hairline bg-elevated p-4 ${
                          isLocked ? "opacity-70" : ""
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="truncate text-sm font-extrabold text-ink">
                              {club.club_name}
                            </h3>
                            <p className="mt-1 truncate text-xs text-ink-muted">
                              {club.league} · {club.country}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                            {t.marketJobOpen ?? "Open"}
                          </span>
                        </div>

                        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-xs sm:grid-cols-4">
                          <div className="min-w-0">
                            <dt className="text-[11px] text-ink-muted">
                              {t.marketReputation ?? "Reputation"}
                            </dt>
                            <dd className="mt-0.5 truncate font-bold text-ink">
                              {getReputationLabel(club, t)}
                            </dd>
                          </div>
                          <div className="min-w-0">
                            <dt className="text-[11px] text-ink-muted">
                              {t.marketWageShort ?? "Wage / week"}
                            </dt>
                            <dd className="mt-0.5 truncate font-bold tabular text-ink">
                              {formatCompactNumber(getWageEstimate(club))}
                            </dd>
                          </div>
                          <div className="min-w-0">
                            <dt className="text-[11px] text-ink-muted">
                              {t.marketBoardExpectation ?? "Board expectation"}
                            </dt>
                            <dd className="mt-0.5 truncate font-bold text-ink">
                              {getLocalizedExpectation(club.board_expectation, t)}
                            </dd>
                          </div>
                          <div className="min-w-0">
                            <dt className="text-[11px] text-ink-muted">
                              {t.marketPositionShort ?? "Position"}
                            </dt>
                            <dd className="mt-0.5 font-bold tabular text-ink">
                              {security?.position ?? "—"}
                            </dd>
                          </div>
                        </dl>

                        {/* Reputation vs requirement */}
                        <div className="mt-4">
                          <div className="relative h-1.5 w-full rounded-full bg-hairline/60">
                            <div
                              className={`h-full rounded-full ${
                                isLocked ? "bg-red-400/80" : "bg-accent-bright"
                              }`}
                              style={{ width: `${Math.min(100, managerReputation)}%` }}
                            />
                            <div
                              className="absolute top-1/2 h-3.5 w-0.5 -translate-y-1/2 rounded bg-ink"
                              style={{ left: `${Math.min(100, minimumReputation)}%` }}
                            />
                          </div>
                          <div className="mt-1.5 flex justify-between text-[11px] tabular text-ink-muted">
                            <span>{managerReputation}</span>
                            <span>
                              {t.marketRequiredReputationShort ?? "Required reputation"}: {minimumReputation}
                            </span>
                          </div>
                        </div>

                        <div className="mt-4 flex items-center justify-end gap-2">
                          <ShortlistButton
                            active={shortlisted}
                            disabled={marketLoading}
                            label={
                              shortlisted
                                ? t.marketShortlisted ?? "Shortlisted"
                                : t.marketShortlist ?? "Shortlist"
                            }
                            onClick={() => toggleClubShortlist(clubId)}
                          />
                          <button
                            type="button"
                            disabled={marketLoading || isLocked || alreadyApplied}
                            onClick={() => applyForJob(club)}
                            className="min-w-24 rounded bg-accent px-4 py-2 text-xs font-extrabold text-canvas hover:bg-accent-bright disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {isLocked
                              ? t.marketLocked ?? "Locked"
                              : alreadyApplied && applicationStatus
                                ? getManagerApplicationStatusLabel(
                                    applicationStatus,
                                    t
                                  )
                                : t.marketApply ?? "Apply"}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {renderHotSeatRadar()}
            </div>
          )}

          {activeTab === "freeAgents" && (
            <section className="space-y-4">
              <div className="flex justify-end">
                <div className="w-full sm:w-56">{reputationSelect}</div>
              </div>
              {filteredAgents.length === 0 ? (
                <EmptyPanel
                  title={
                    t.marketNoAgentsForFilter ??
                    "No free agents match this filter."
                  }
                />
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredAgents.map((agent) => {
                    const isApproached =
                      marketState.approachedManagerIds.includes(agent.id);
                    const isShortlisted =
                      marketState.shortlistedManagerIds.includes(agent.id);
                    const style = t[agent.styleKey] ?? "Adaptive";
                    return (
                      <article
                        key={agent.id}
                        className="rounded-menu border border-hairline bg-elevated p-4"
                      >
                        <div className="flex items-center gap-3">
                          <div
                            aria-hidden="true"
                            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface text-xs font-bold text-ink-muted"
                          >
                            {initials(agent.name)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <h4 className="truncate text-sm font-extrabold text-ink">
                              {agent.name}
                            </h4>
                            <p className="truncate text-xs text-ink-muted">
                              {agent.nationality}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-full border border-accent/30 bg-accent/5 px-2 py-0.5 text-[11px] font-bold tabular text-accent-bright">
                            {agent.reputation}
                          </span>
                        </div>
                        <dl className="mt-4 space-y-2 text-xs">
                          <div className="flex justify-between gap-2">
                            <dt className="text-ink-muted">{t.marketTacticalStyle ?? "Tactical style"}</dt>
                            <dd className="font-semibold text-ink">{style}</dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt className="text-ink-muted">{t.marketWageShort ?? "Wage / week"}</dt>
                            <dd className="font-semibold tabular text-ink">
                              {formatCompactNumber(agent.weeklyWage)}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt className="text-ink-muted">{t.marketPreviousClub ?? "Previous club"}</dt>
                            <dd className="max-w-[55%] truncate font-semibold text-ink">
                              {agent.previousClub || "—"}
                            </dd>
                          </div>
                        </dl>
                        <div className="mt-4 flex items-center gap-2">
                          <ShortlistButton
                            active={isShortlisted}
                            disabled={marketLoading}
                            label={
                              isShortlisted
                                ? t.marketShortlisted ?? "Shortlisted"
                                : t.marketShortlist ?? "Shortlist"
                            }
                            onClick={() => toggleManagerShortlist(agent.id)}
                          />
                          <button
                            type="button"
                            disabled={marketLoading || isApproached}
                            onClick={() => approachManager(agent)}
                            className="flex-1 rounded bg-accent px-3 py-2 text-xs font-extrabold text-canvas hover:bg-accent-bright disabled:opacity-50"
                          >
                            {isApproached
                              ? t.marketApproached ?? "Approached"
                              : t.marketApproach ?? "Approach"}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {activeTab === "applications" &&
            (applications.length === 0 ? (
              <EmptyPanel
                title={
                  t.marketNoApplications ??
                  "You have not applied for any jobs."
                }
              >
                <button
                  type="button"
                  onClick={() => setActiveTab("jobs")}
                  className="mt-4 rounded-menu border border-accent/40 px-3 py-2 text-xs font-bold text-accent-bright hover:bg-accent/10"
                >
                  {t.marketBrowseJobs ?? "Browse open jobs"}
                </button>
              </EmptyPanel>
            ) : (
              <ul className="divide-y divide-hairline/60 rounded-menu border border-hairline">
                {applications.map((application) => {
                  const status = getManagerApplicationStatus(
                    application,
                    currentDate
                  );
                  return (
                    <li
                      key={`${application.clubId}-${application.appliedAt}`}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-elevated/60"
                    >
                      <div className="min-w-0">
                        <h4 className="truncate text-sm font-bold text-ink">
                          {application.clubName}
                        </h4>
                        <p className="mt-0.5 truncate text-xs text-ink-muted">
                          {application.league} · {application.appliedAt}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_STYLES[status]}`}
                        >
                          {getManagerApplicationStatusLabel(status, t)}
                        </span>
                        {status === "offer" && (
                          <span className="max-w-64 text-right text-[11px] text-ink-muted">
                            {t.marketOfferTrackOnly ??
                              "Offer recorded only; your current club remains unchanged."}
                          </span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            ))}

          {activeTab === "moves" && (
            <EmptyPanel
              title={
                (t.marketNoMoves ??
                  "No manager appointments have been recorded this season. The market review is expected after {date}.").replace(
                  "{date}",
                  nextReview
                )
              }
            />
          )}
        </div>
      </div>
    </section>
  );
}