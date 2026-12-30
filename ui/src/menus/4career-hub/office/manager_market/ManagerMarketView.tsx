import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "../../../../i18n/useTranslation";
import type { TeamOption } from "../../../2team-picker/TeamPickerScreen";
import type { FixtureItem } from "../fixtures/fixturesData";
import { getLeagueStandings } from "../standings/standingsData";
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
        setMarketState(loadManagerMarketState(window.localStorage, saveId));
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
        setHistory(loadCareerSeasonRecords(window.localStorage, saveId));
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
    return () => {
      active = false;
      window.removeEventListener(MANAGER_MARKET_UPDATED_EVENT, refreshMarket);
      window.removeEventListener(
        CAREER_SEASON_RECORDS_UPDATED_EVENT,
        refreshHistory
      );
    };
  }, [saveId]);

  const saveState = (next: ManagerMarketState) => {
    try {
      saveManagerMarketState(window.localStorage, saveId, next);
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

  const renderHotSeatRadar = () => (
    <section className="rounded-menu border border-hairline bg-elevated p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-ink">
            {t.marketHotSeatTitle ?? "Hot Seat Radar"}
          </h3>
          <p className="mt-1 text-[11px] text-ink-muted">
            {t.marketHotSeatSubtitle ??
              "Clubs under pressure based on league position and board expectations."}
          </p>
        </div>
      </div>
      {hotSeats.length === 0 ? (
        <p className="text-xs text-ink-muted">
          {(t.marketNoHotSeats ?? "No clubs are under immediate pressure. Next market review: {date}.").replace(
            "{date}",
            nextReview
          )}
        </p>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {hotSeats.map((club) => {
            const security = securityByClub.get(getManagerMarketClubId(club));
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
                    <div className="mt-1 truncate text-[10px] text-ink-muted">
                      {club.league} · {club.country}
                    </div>
                  </div>
                  <span className="shrink-0 rounded bg-amber-500/10 px-2 py-1 text-[10px] font-bold text-amber-200">
                    {security?.pressure ?? 0}%
                  </span>
                </div>
                <div className="mt-2 text-[10px] text-ink-muted">
                  {(t.marketPositionLabel ?? "League position: {position}").replace(
                    "{position}",
                    String(security?.position ?? "—")
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );

  return (
    <section className="flex h-full min-h-0 flex-col gap-3">
      <header className="rounded-menu border border-hairline bg-surface px-5 py-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-accent-bright">
              {t.managerMarketTitle ?? "Manager Market"}
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              {t.marketSubtitle ??
                "Explore openings, track applications, and monitor manager security."}
            </p>
          </div>
          <div className="rounded-menu border border-accent/30 bg-accent/5 px-3 py-2">
            <div className="text-[10px] text-ink-muted">
              {t.marketYourReputation ?? "Your reputation"}
            </div>
            <div className="mt-0.5 text-lg font-black tabular text-accent-bright">
              {managerReputation}
              <span className="text-xs font-semibold text-ink-muted"> / 100</span>
            </div>
          </div>
        </div>
      </header>

      {storageError && (
        <div className="rounded-menu border border-red-500/40 bg-red-950/20 px-4 py-3 text-xs text-red-200">
          {t.marketStorageError ?? "Manager market data could not be saved or loaded."}{" "}
          {storageError}
        </div>
      )}
      {actionMessage && (
        <div className="rounded-menu border border-accent/30 bg-accent/5 px-4 py-3 text-xs text-accent-bright">
          {actionMessage}
        </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col rounded-menu border border-hairline bg-surface p-3 sm:p-4">
        <nav
          aria-label={t.marketTabsLabel ?? "Manager market sections"}
          className="grid grid-cols-2 gap-1 rounded-menu border border-hairline bg-elevated p-1 sm:grid-cols-4"
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex min-h-10 items-center justify-center gap-2 rounded px-2 text-xs font-bold transition ${
                activeTab === tab.id
                  ? "bg-accent text-canvas"
                  : "text-ink-muted hover:bg-surface hover:text-ink"
              }`}
            >
              {tab.label}
              {typeof tab.count === "number" && (
                <span className="rounded-full bg-canvas/20 px-1.5 py-0.5 text-[10px]">
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="min-h-0 flex-1 overflow-y-auto pt-4">
          {activeTab === "jobs" && (
            <div className="space-y-4">
              <section className="rounded-menu border border-hairline bg-elevated p-3">
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                  <label className="space-y-1 text-[10px] font-semibold text-ink-muted">
                    <span>{t.marketCountryFilter ?? "Country"}</span>
                    <select
                      value={countryFilter}
                      onChange={(event) => {
                        setCountryFilter(event.target.value);
                        setLeagueFilter("all");
                      }}
                      className="w-full rounded border border-hairline bg-surface px-2 py-2 text-xs text-ink"
                    >
                      <option value="all">{t.marketAllCountries ?? "All countries"}</option>
                      {countries.map((country) => (
                        <option key={country} value={country}>{country}</option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1 text-[10px] font-semibold text-ink-muted">
                    <span>{t.marketLeagueFilter ?? "League"}</span>
                    <select
                      value={leagueFilter}
                      onChange={(event) => setLeagueFilter(event.target.value)}
                      className="w-full rounded border border-hairline bg-surface px-2 py-2 text-xs text-ink"
                    >
                      <option value="all">{t.marketAllLeagues ?? "All leagues"}</option>
                      {leagues.map((league) => (
                        <option key={league} value={league}>{league}</option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1 text-[10px] font-semibold text-ink-muted">
                    <span>{t.marketTierFilter ?? "Tier"}</span>
                    <select
                      value={tierFilter}
                      onChange={(event) => setTierFilter(event.target.value)}
                      className="w-full rounded border border-hairline bg-surface px-2 py-2 text-xs text-ink"
                    >
                      <option value="all">{t.marketAllTiers ?? "All tiers"}</option>
                      <option value="1">{t.marketTierOne ?? "Tier 1"}</option>
                      <option value="2">{t.marketTierTwo ?? "Tier 2"}</option>
                      <option value="3">{t.marketTierThree ?? "Tier 3"}</option>
                      <option value="4+">{t.marketTierFourPlus ?? "Tier 4+"}</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-[10px] font-semibold text-ink-muted">
                    <span>{t.marketReputationFilter ?? "Reputation"}</span>
                    <select
                      value={reputationFilter}
                      onChange={(event) => setReputationFilter(event.target.value)}
                      className="w-full rounded border border-hairline bg-surface px-2 py-2 text-xs text-ink"
                    >
                      <option value="all">{t.marketAllReputations ?? "All reputations"}</option>
                      {[
                        ["global", t.marketRepGlobal ?? "Global"],
                        ["continental", t.marketRepContinental ?? "Continental"],
                        ["national", t.marketRepNational ?? "National"],
                        ["regional", t.marketRepRegional ?? "Regional"],
                        ["local", t.marketRepLocal ?? "Local"],
                      ].map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1 text-[10px] font-semibold text-ink-muted">
                    <span>{t.marketRoleFilter ?? "Role"}</span>
                    <select
                      value={roleFilter}
                      onChange={(event) => setRoleFilter(event.target.value as ClubRoleFilter)}
                      className="w-full rounded border border-hairline bg-surface px-2 py-2 text-xs text-ink"
                    >
                      <option value="all">{t.marketAllRoles ?? "All roles"}</option>
                      <option value="club">{t.marketClubRole ?? "Club"}</option>
                      <option value="national">{t.marketNationalRole ?? "National team"}</option>
                    </select>
                  </label>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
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
                    onClick={() => setShowShortlistedOnly((value) => !value)}
                    className={`rounded border px-3 py-1.5 text-xs font-semibold ${
                      showShortlistedOnly
                        ? "border-accent bg-accent/10 text-accent-bright"
                        : "border-hairline text-ink-muted hover:text-ink"
                    }`}
                  >
                    {showShortlistedOnly
                      ? t.marketShowAllJobs ?? "Show all jobs"
                      : `${t.marketViewShortlisted ?? "View shortlisted"} (${marketState.shortlistedClubIds.length})`}
                  </button>
                </div>
              </section>

              {roleFilter === "national" ? (
                <div className="rounded-menu border border-hairline bg-elevated p-5 text-sm text-ink-muted">
                  {t.marketNoNationalJobs ??
                    "National-team vacancies are not available in this career database yet."}
                </div>
              ) : marketLoading ? (
                <div className="rounded-menu border border-hairline bg-elevated p-5 text-sm text-ink-muted">
                  {t.marketLoading ?? "Loading manager market..."}
                </div>
              ) : openJobs.length === 0 ? (
                <div className="rounded-menu border border-hairline bg-elevated p-5">
                  <h3 className="text-sm font-bold text-ink">
                    {t.managerMarketEmpty ?? "No available managerial jobs at the moment."}
                  </h3>
                  <p className="mt-2 text-xs text-ink-muted">
                    {(t.marketNextReview ?? "The next vacancy review is expected after {date}.").replace(
                      "{date}",
                      nextReview
                    )}
                  </p>
                  {showShortlistedOnly && (
                    <p className="mt-2 text-xs text-ink-muted">
                      {t.marketShortlistEmpty ??
                        "No shortlisted clubs currently have an open position."}
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={
                        boardMeetingPending ||
                        marketLoading
                      }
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
                </div>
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
                    return (
                      <article
                        key={clubId}
                        className="rounded-menu border border-hairline bg-elevated p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="truncate text-sm font-extrabold text-ink">
                              {club.club_name}
                            </h3>
                            <p className="mt-1 truncate text-xs text-ink-muted">
                              {club.league} · {club.country} · {t.marketTier ?? "Tier"} {club.tier}
                            </p>
                          </div>
                          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold text-emerald-200">
                            {t.marketJobOpen ?? "Open"}
                          </span>
                        </div>
                        <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                          <div className="rounded bg-surface px-2.5 py-2">
                            <span className="text-ink-muted">
                              {t.marketReputation ?? "Reputation"}
                            </span>
                            <div className="mt-1 font-bold text-ink">
                              {getReputationLabel(club, t)}
                            </div>
                          </div>
                          <div className="rounded bg-surface px-2.5 py-2">
                            <span className="text-ink-muted">
                              {t.marketWageBudget ?? "Est. wage budget / week"}
                            </span>
                            <div className="mt-1 font-bold text-ink">
                              {formatCompactNumber(getWageEstimate(club))}
                            </div>
                          </div>
                          <div className="rounded bg-surface px-2.5 py-2">
                            <span className="text-ink-muted">
                              {t.marketBoardExpectation ?? "Board expectation"}
                            </span>
                            <div className="mt-1 truncate font-bold text-ink">
                              {getLocalizedExpectation(club.board_expectation, t)}
                            </div>
                          </div>
                          <div className="rounded bg-surface px-2.5 py-2">
                            <span className="text-ink-muted">
                              {t.marketMinimumReputation ?? "Minimum manager reputation"}
                            </span>
                            <div className="mt-1 font-bold text-ink">
                              {minimumReputation}/100
                            </div>
                          </div>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                          <div className="text-[10px] text-ink-muted">
                            {isLocked
                              ? (t.marketLockedReason ??
                                  "Locked: your reputation is below the required {required}.").replace(
                                  "{required}",
                                  String(minimumReputation)
                                )
                              : (t.marketYourReputationShort ??
                                  "Your reputation: {reputation}/100").replace(
                                  "{reputation}",
                                  String(managerReputation)
                                )}
                            {security?.position
                              ? ` · ${t.marketPositionShort ?? "Position"} ${security.position}`
                              : ""}
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={marketLoading}
                              onClick={() => toggleClubShortlist(clubId)}
                              className="rounded border border-hairline px-3 py-1.5 text-[11px] font-bold text-ink-muted hover:text-ink disabled:opacity-50"
                            >
                              {marketState.shortlistedClubIds.includes(clubId)
                                ? t.marketShortlisted ?? "Shortlisted"
                                : t.marketShortlist ?? "Shortlist"}
                            </button>
                            <button
                              type="button"
                              disabled={
                                marketLoading ||
                                isLocked ||
                                (applicationStatus !== null &&
                                  applicationStatus !== "declined")
                              }
                              onClick={() => applyForJob(club)}
                              className="rounded bg-accent px-3 py-1.5 text-[11px] font-extrabold text-canvas hover:bg-accent-bright disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {applicationStatus &&
                              applicationStatus !== "declined"
                                ? getManagerApplicationStatusLabel(
                                    applicationStatus,
                                    t
                                  )
                                : t.marketApply ?? "Apply"}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              <div className="grid gap-3 lg:grid-cols-2">
                {renderHotSeatRadar()}
                <section className="rounded-menu border border-hairline bg-elevated p-4">
                  <h3 className="text-sm font-bold text-ink">
                    {t.marketSignals ?? "Market Signals"}
                  </h3>
                  {hotSeats.length === 0 ? (
                    <p className="mt-2 text-xs text-ink-muted">
                      {(t.marketNoRumors ?? "No manager rumors yet. Next review: {date}.").replace(
                        "{date}",
                        nextReview
                      )}
                    </p>
                  ) : (
                    <ul className="mt-2 space-y-2">
                      {hotSeats.slice(0, 3).map((club) => {
                        const security = securityByClub.get(
                          getManagerMarketClubId(club)
                        );
                        return (
                          <li
                            key={getManagerMarketClubId(club)}
                            className="border-l-2 border-amber-400/60 pl-3 text-xs text-ink-muted"
                          >
                            {(t.marketRumorHeadline ??
                              "Pressure is rising at {club} ({position} in {league}).").replace(
                              "{club}",
                              club.club_name
                            ).replace(
                              "{position}",
                              String(security?.position ?? "—")
                            ).replace("{league}", club.league)}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              </div>
            </div>
          )}

          {activeTab === "freeAgents" && (
            <section>
              <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-ink">
                    {t.marketFreeAgentCarousel ?? "Available managers"}
                  </h3>
                  <p className="mt-1 text-xs text-ink-muted">
                    {t.marketFreeAgentNote ??
                      "Generated free-agent profiles. Shortlists and approaches are saved to this career."}
                  </p>
                </div>
                <label className="text-[10px] font-semibold text-ink-muted">
                  <span className="mr-2">{t.marketReputationFilter ?? "Reputation"}</span>
                  <select
                    value={reputationFilter}
                    onChange={(event) => setReputationFilter(event.target.value)}
                    className="rounded border border-hairline bg-elevated px-2 py-2 text-xs text-ink"
                  >
                    <option value="all">{t.marketAllReputations ?? "All reputations"}</option>
                    {[
                      ["global", t.marketRepGlobal ?? "Global"],
                      ["continental", t.marketRepContinental ?? "Continental"],
                      ["national", t.marketRepNational ?? "National"],
                      ["regional", t.marketRepRegional ?? "Regional"],
                      ["local", t.marketRepLocal ?? "Local"],
                    ].map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </label>
              </div>
              {filteredAgents.length === 0 ? (
                <p className="rounded-menu border border-hairline bg-elevated p-4 text-xs text-ink-muted">
                  {t.marketNoAgentsForFilter ?? "No free agents match this filter."}
                </p>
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
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="text-sm font-extrabold text-ink">
                              {agent.name}
                            </h4>
                            <p className="mt-1 text-xs text-ink-muted">
                              {agent.nationality}
                            </p>
                          </div>
                          <span className="rounded-full border border-accent/30 bg-accent/5 px-2 py-1 text-[10px] font-bold text-accent-bright">
                            {agent.reputation}/100
                          </span>
                        </div>
                        <dl className="mt-3 space-y-2 text-xs">
                          <div className="flex justify-between gap-2">
                            <dt className="text-ink-muted">{t.marketTacticalStyle ?? "Tactical style"}</dt>
                            <dd className="font-semibold text-ink">{style}</dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt className="text-ink-muted">{t.marketWageDemand ?? "Wage demand / week"}</dt>
                            <dd className="font-semibold text-ink">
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
                        <div className="mt-4 flex gap-2">
                          <button
                            type="button"
                            disabled={marketLoading}
                            onClick={() => toggleManagerShortlist(agent.id)}
                            className="flex-1 rounded border border-hairline px-3 py-2 text-[11px] font-bold text-ink-muted hover:text-ink disabled:opacity-50"
                          >
                            {isShortlisted
                              ? t.marketShortlisted ?? "Shortlisted"
                              : t.marketShortlist ?? "Shortlist"}
                          </button>
                          <button
                            type="button"
                            disabled={marketLoading || isApproached}
                            onClick={() => approachManager(agent)}
                            className="flex-1 rounded bg-accent px-3 py-2 text-[11px] font-extrabold text-canvas hover:bg-accent-bright disabled:opacity-50"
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

          {activeTab === "applications" && (
            <section>
              <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-ink">
                    {t.marketMyApplications ?? "My Applications"}
                  </h3>
                  <p className="mt-1 text-xs text-ink-muted">
                    {t.marketApplicationsNote ??
                      "Applications progress with the in-game calendar. Offers are tracked here; this board does not change your club."}
                  </p>
                </div>
              </div>
              {applications.length === 0 ? (
                <div className="rounded-menu border border-hairline bg-elevated p-5">
                  <p className="text-sm font-bold text-ink">
                    {t.marketNoApplications ?? "You have not applied for any jobs."}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab("jobs")}
                    className="mt-3 rounded-menu border border-accent/40 px-3 py-2 text-xs font-bold text-accent-bright hover:bg-accent/10"
                  >
                    {t.marketBrowseJobs ?? "Browse open jobs"}
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {applications.map((application) => {
                    const status = getManagerApplicationStatus(
                      application,
                      currentDate
                    );
                    return (
                      <article
                        key={`${application.clubId}-${application.appliedAt}`}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-menu border border-hairline bg-elevated p-4"
                      >
                        <div>
                          <h4 className="text-sm font-bold text-ink">
                            {application.clubName}
                          </h4>
                          <p className="mt-1 text-xs text-ink-muted">
                            {application.league} · {application.country} · {application.appliedAt}
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="text-xs font-bold text-accent-bright">
                            {getManagerApplicationStatusLabel(status, t)}
                          </div>
                          <div className="mt-1 text-[10px] text-ink-muted">
                            {t.marketRequiredReputationShort ?? "Required reputation"}: {application.minimumReputation}
                          </div>
                          {status === "offer" && (
                            <div className="mt-1 text-[10px] text-ink-muted">
                              {t.marketOfferTrackOnly ??
                                "Offer recorded only; your current club remains unchanged."}
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {activeTab === "moves" && (
            <section className="rounded-menu border border-hairline bg-elevated p-5">
              <h3 className="text-sm font-bold text-ink">
                {t.marketRecentMoves ?? "Recent Moves"}
              </h3>
              <p className="mt-2 text-xs text-ink-muted">
                {(t.marketNoMoves ??
                  "No manager appointments have been recorded this season. The market review is expected after {date}.").replace(
                  "{date}",
                  nextReview
                )}
              </p>
            </section>
          )}
        </div>
      </div>
    </section>
  );
}
