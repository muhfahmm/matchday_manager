import { useState, useMemo, useEffect } from "react";
import { useTranslation } from "../../../../i18n/useTranslation";
import {
  LEAGUE_STANDINGS_UPDATED_EVENT,
  getLeagueStandings,
  type ContinentalCompetitionTeam,
  type BracketRound,
  type StandingRow,
} from "./standingsData";
import {
  getCupMatchFixtureDate,
  getLeaguePlayoffFixtures,
  getSeasonStartYear,
  getSeasonEndDate,
  getRecordedFixtureResult,
  getRecordedLeagueResults,
  getRecordedContinentalResults,
  normalizeFixtureClubName,
  PLAYOFF_FIXTURES_UPDATED_EVENT,
  type FixtureItem,
} from "../fixtures/fixturesData";
import { calculateStandings } from "../../../../backend/rustBackend";
import { getCupRoundLegCount } from "../fixtures/cupSchedule";
import { StandingsTable } from "./StandingsTable";
import { ContinentalStandingsPage } from "./ContinentalStandingsPage";
import { CupBracketView } from "./CupBracketView";
import { PromotionPlayoffPage } from "./PromotionPlayoffPage";
import { PROMOTION_RELEGATION_RULES } from "../../../../competitionLogic/england/promotionRelegationRules";
import { CountryPickerModal } from "../../../2team-picker/CountryPickerModal";
import { getActiveLang } from "../../../../i18n/useTranslation";
import {
  EFL_CUP_RULES,
  FA_CUP_RULES,
  getDomesticCupRules,
  type CupCompetitionId,
} from "../../../../competitionLogic/england/rulesLogic";
import {
  CUP_DRAW_UPDATED_EVENT,
  getStoredCupDraw,
} from "../cup_draw/cupDrawLogic";
import {
  calculateEuropeanSlotAllocation,
  getEuropeanAssociationProfile,
} from "../../../../competitionLogic/europe/europeanSlotsLogic";

type StandingsSubTab = "league" | "ucl" | "uel" | "uecl" | "cup";

interface DatabaseLeagueTeam {
  country: string;
  league: string;
  tier: number;
  club_name: string;
}

interface StandingsTabProps {
  saveId: string;
  careerTeams: DatabaseLeagueTeam[];
  careerTeamsLoading: boolean;
  careerTeamsError: string | null;
  currentDate?: string;
  team?: {
    country?: string;
    name?: string;
    club_name?: string;
    league?: string;
    cup_competitions?: string;
  } | null;
}

function getCupRules(
  cupId: CupCompetitionId,
  cupName: string,
  teamCount: number
) {
  return cupId === "efl_cup"
    ? EFL_CUP_RULES
    : cupId === "fa_cup"
      ? FA_CUP_RULES
      : getDomesticCupRules(cupName, teamCount);
}

function getCupWinner(
  cupId: CupCompetitionId,
  cupName: string,
  teamCount: number
): string | undefined {
  const rules = getCupRules(cupId, cupName, teamCount);
  const finalRound = rules.rounds[rules.rounds.length - 1]?.round;
  if (finalRound === undefined) return undefined;
  return getStoredCupDraw(cupId, finalRound).find(
    (match) => match.winner
  )?.winner;
}

export function StandingsTab({
  saveId,
  careerTeams,
  careerTeamsLoading,
  careerTeamsError,
  team,
  currentDate = "2026-07-01",
}: StandingsTabProps) {
  const t = useTranslation("career-hub");
  const [subTab, setSubTab] = useState<string>("league");

  const leagueName = team?.league ?? "Premier League";
  const homeCountry = team?.country ?? "England";
  const [selectedLeague, setSelectedLeague] = useState<string>(leagueName);
  const [selectedCountry, setSelectedCountry] = useState(
    homeCountry
  );
  const [leagueMenuOpen, setLeagueMenuOpen] = useState(false);
  const [otherLeaguePickerOpen, setOtherLeaguePickerOpen] = useState(false);
  const [allLeagueTeams, setAllLeagueTeams] = useState<DatabaseLeagueTeam[]>([]);
  const [allLeagueTeamsLoading, setAllLeagueTeamsLoading] = useState(true);
  const [allLeagueTeamsError, setAllLeagueTeamsError] = useState<string | null>(
    null
  );
  const teamsLoading =
    selectedCountry === homeCountry
      ? careerTeamsLoading
      : allLeagueTeamsLoading;
  const teamsError =
    selectedCountry === homeCountry
      ? careerTeamsLoading
        ? null
        : careerTeamsError
      : allLeagueTeamsLoading
        ? null
        : allLeagueTeamsError;
  const [competitionTeams, setCompetitionTeams] = useState<
    ContinentalCompetitionTeam[]
  >([]);
  const [competitionTeamsLoading, setCompetitionTeamsLoading] = useState(true);
  const [competitionTeamsError, setCompetitionTeamsError] = useState<
    string | null
  >(null);
  const [leagueStandingsVersion, setLeagueStandingsVersion] = useState(0);
  const [leagueRows, setLeagueRows] = useState<StandingRow[]>([]);
  const [leagueCalculationLoading, setLeagueCalculationLoading] =
    useState(true);
  const [leagueCalculationError, setLeagueCalculationError] = useState<
    string | null
  >(null);
  const [continentalRows, setContinentalRows] = useState<
    Record<"ucl" | "uel" | "uecl", StandingRow[]>
  >({ ucl: [], uel: [], uecl: [] });
  const [continentalCalculationLoading, setContinentalCalculationLoading] =
    useState(true);
  const [continentalCalculationError, setContinentalCalculationError] =
    useState<string | null>(null);
  const [playoffVersion, setPlayoffVersion] = useState(0);
  const [seasonMovements, setSeasonMovements] = useState<
    {
      club_name: string;
      to_league: string;
      movement: "promotion" | "relegation";
    }[]
  >([]);

  useEffect(() => {
    let active = true;
    const getTeams = window.matchdayApi?.getTeams;
    if (!getTeams) {
      const message = "Could not load leagues: the database bridge is unavailable.";
      console.error(message);
      setAllLeagueTeamsError(message);
      setAllLeagueTeamsLoading(false);
      return () => {
        active = false;
      };
    }

    getTeams()
      .then((rows) => {
        if (!active) return;
        setAllLeagueTeams(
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
      .catch((error: unknown) => {
        if (!active) return;
        console.error("Could not load teams across all leagues.", error);
        setAllLeagueTeamsError(
          error instanceof Error
            ? error.message
            : "Could not load teams across all leagues."
        );
      })
      .finally(() => {
        if (active) setAllLeagueTeamsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setSelectedCountry(homeCountry);
    setSelectedLeague(leagueName);
  }, [homeCountry, leagueName]);

  useEffect(() => {
    let active = true;
    const api = window.matchdayApi;
    const loadCompetitionTeams =
      api?.getContinentalTeams ?? api?.getTeams;
    if (!loadCompetitionTeams) {
      const message =
        "Could not load continental competition teams: the database bridge is unavailable.";
      console.error(message);
      setCompetitionTeamsError(message);
      setCompetitionTeamsLoading(false);
      return () => {
        active = false;
      };
    }

    loadCompetitionTeams()
      .then((rows) => {
        if (active) setCompetitionTeams(rows);
      })
      .catch((error: unknown) => {
        if (!active) return;
        console.error("Could not load continental competition teams.", error);
        setCompetitionTeamsError(
          "Could not load continental competition teams from the database."
        );
      })
      .finally(() => {
        if (active) setCompetitionTeamsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const seasonYear = getSeasonStartYear(currentDate);
    if (!saveId || !window.matchdayApi?.getSeasonMovements) return;
    window.matchdayApi
      .getSeasonMovements({ saveId, seasonYear: seasonYear - 1 })
      .then((movements) => {
        console.log("Season movement badges", {
          saveId,
          seasonYear: seasonYear - 1,
          count: movements.length,
        });
        setSeasonMovements(movements);
      })
      .catch((error: unknown) => {
        console.error("Could not load season movements.", error);
        setSeasonMovements([]);
      });
  }, [saveId, currentDate]);

  const countryDivisions = useMemo(() => {
    const divisions = new Map<
      string,
      { name: string; tier: number; teams: string[] }
    >();
    const sourceTeams =
      selectedCountry === homeCountry ? careerTeams : allLeagueTeams;
    for (const row of sourceTeams) {
      if (
        row.country !== selectedCountry ||
        !row.league ||
        !row.club_name
      ) {
        continue;
      }
      const division = divisions.get(row.league) ?? {
        name: row.league,
        tier: row.tier,
        teams: [],
      };
      division.teams.push(row.club_name);
      divisions.set(row.league, division);
    }
    return Array.from(divisions.values()).sort(
      (a, b) => a.tier - b.tier || a.name.localeCompare(b.name)
    );
  }, [allLeagueTeams, careerTeams, homeCountry, selectedCountry]);
  const availableCountries = useMemo(() => {
    const clubsByCountry = new Map<string, Set<string>>();
    for (const row of [...allLeagueTeams, ...careerTeams]) {
      if (!row.country || !row.league || !row.club_name) continue;
      const clubs = clubsByCountry.get(row.country) ?? new Set<string>();
      clubs.add(row.club_name);
      clubsByCountry.set(row.country, clubs);
    }
    return Array.from(clubsByCountry, ([name, clubs]) => ({
      name,
      count: clubs.size,
    }));
  }, [allLeagueTeams, careerTeams]);

  useEffect(() => {
    if (countryDivisions.length === 0) return;
    if (countryDivisions.some((division) => division.name === selectedLeague)) {
      return;
    }
    const preferredLeague =
      selectedCountry === homeCountry
        ? team?.league
        : undefined;
    if (preferredLeague && countryDivisions.some((d) => d.name === preferredLeague)) {
      setSelectedLeague(preferredLeague);
    } else {
      setSelectedLeague(countryDivisions[0].name);
    }
  }, [countryDivisions, homeCountry, selectedCountry, selectedLeague, team?.league]);

  const domesticCups = useMemo(() => {
    const raw = team?.cup_competitions ?? "FA Cup | Carabao Cup";
    return raw
      .split(/[|,]/)
      .map((c) => c.trim())
      .filter(
        (c) =>
          c.length > 0 &&
          !/champions|europa|conference|continental|ucl|uel/i.test(c)
      );
  }, [team?.cup_competitions]);

  const userClubName = team?.club_name ?? team?.name;
  const dict = t as unknown as Record<string, string>;

  const activeDivision =
    countryDivisions.find((d) => d.name === selectedLeague);
  const movementRules = Object.values(PROMOTION_RELEGATION_RULES).find(
    (rules) => rules.name === selectedLeague
  );
  useEffect(() => {
    if (subTab === "playoff" && !movementRules?.playoffPositions.length) {
      setSubTab("league");
    }
  }, [movementRules, subTab]);
  const playoffFixtures = useMemo<FixtureItem[]>(
    () =>
      getLeaguePlayoffFixtures(
        selectedLeague,
        activeDivision?.teams ?? [],
        getSeasonStartYear(currentDate)
      ),
    [
      activeDivision,
      currentDate,
      leagueStandingsVersion,
      playoffVersion,
      selectedLeague,
    ]
  );
  const playoffWinnerClub = playoffFixtures.find(
    (fixture) => fixture.playoffRound === "final"
  )?.playoffWinner;
  const localLeagueRows = useMemo(
    () =>
      getLeagueStandings(
        activeDivision?.teams ?? [],
        activeDivision?.name ?? selectedLeague,
        playoffWinnerClub,
        countryDivisions.length === 1,
        activeDivision?.tier === 1,
        selectedCountry
      ),
    [
      activeDivision,
      countryDivisions.length,
      leagueStandingsVersion,
      playoffWinnerClub,
      selectedCountry,
      selectedLeague,
    ]
  );
  useEffect(() => {
    let active = true;
    const teams = activeDivision?.teams ?? [];
    setLeagueCalculationLoading(true);
    setLeagueCalculationError(null);
    const zonesByPosition: Record<number, string> = {};
    for (const row of localLeagueRows) {
      if (row.zone) zonesByPosition[row.pos] = row.zone;
    }
    void calculateStandings({
      teams,
      matches: getRecordedLeagueResults(teams).map(
        ({ home, away, homeScore, awayScore }) => ({
          home,
          away,
          homeScore,
          awayScore,
        })
      ),
      zonesByPosition,
    })
      .then((rows) => {
        if (active) setLeagueRows(rows);
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message =
          error instanceof Error ? error.message : String(error);
        console.error("Could not calculate league standings with Rust.", error);
        setLeagueCalculationError(message);
      })
      .finally(() => {
        if (active) setLeagueCalculationLoading(false);
      });
    return () => {
      active = false;
    };
  }, [
    activeDivision,
    leagueStandingsVersion,
    localLeagueRows,
    selectedLeague,
  ]);
  const matchdayOneComplete =
    leagueRows.length > 0 && leagueRows.every((row) => row.played >= 1);
  const seasonComplete =
    currentDate >=
    getSeasonEndDate(getSeasonStartYear(currentDate));
  const promotedClubs = matchdayOneComplete
    ? new Set<string>()
    : new Set(
        seasonMovements
          .filter(
            (movement) =>
              movement.movement === "promotion" &&
              movement.to_league === selectedLeague
          )
          .map((movement) => movement.club_name)
      );
  const relegatedClubs = matchdayOneComplete
    ? new Set<string>()
    : new Set(
        seasonMovements
          .filter(
            (movement) =>
              movement.movement === "relegation" &&
              movement.to_league === selectedLeague
          )
          .map((movement) => movement.club_name)
      );
  const [cupVersion, setCupVersion] = useState(0);
  const europeanAllocation = useMemo(() => {
    if (!getEuropeanAssociationProfile(team?.country)) {
      return { ucl: [], uel: [], uecl: [], stageByClub: {} };
    }

    const cupNames =
      team?.cup_competitions
        ?.split(/[|,]/)
        .map((cup) => cup.trim())
        .filter(Boolean) ?? [];
    const domesticCupName =
      team?.country === "England"
        ? "FA Cup"
        : cupNames.find((cup) => {
            const normalized = cup.toLowerCase();
            return (
              !normalized.includes("fa cup") &&
              !normalized.includes("carabao") &&
              !normalized.includes("efl cup") &&
              !/champions|europa|conference|continental|ucl|uel/i.test(normalized)
            );
          }) ?? "Domestic Cup";
    const teamCount = activeDivision?.teams.length ?? 18;
    const domesticCupId =
      team?.country === "England" ? "fa_cup" : "domestic_cup";
    const domesticCupWinner = getCupWinner(
      domesticCupId,
      domesticCupName,
      teamCount
    );
    const leagueCupWinner =
      team?.country === "England"
        ? getCupWinner("efl_cup", "Carabao Cup", teamCount)
        : undefined;

    return calculateEuropeanSlotAllocation({
      country: team?.country,
      leagueRows: leagueRows.map((row) => ({ club: row.club, pos: row.pos })),
      leagueTier: activeDivision?.tier,
      domesticCupWinner,
      leagueCupWinner,
    });
  }, [
    activeDivision?.teams.length,
    activeDivision?.tier,
    cupVersion,
    leagueRows,
    team?.country,
    team?.cup_competitions,
  ]);
  const europeanCompetitionTeams = useMemo(
    () =>
      seasonComplete
        ? leagueRows.map((row) => ({
            club_name: row.club,
            ucl: europeanAllocation.ucl.includes(row.club),
            uel: europeanAllocation.uel.includes(row.club),
            uecl: europeanAllocation.uecl.includes(row.club),
          }))
        : competitionTeams,
    [competitionTeams, europeanAllocation, leagueRows, seasonComplete]
  );
  useEffect(() => {
    let active = true;
    setContinentalCalculationLoading(true);
    setContinentalCalculationError(null);
    const competitions = ["ucl", "uel", "uecl"] as const;
    void Promise.all(
      competitions.map(async (competition) => {
        const teams = europeanCompetitionTeams
          .filter((entry) => entry[competition])
          .map((entry) => entry.club_name);
        const teamKeys = new Set(
          teams.map((club) => normalizeFixtureClubName(club))
        );
        const rows = await calculateStandings({
          teams,
          matches: getRecordedContinentalResults(competition).map(
            ({ home, away, homeScore, awayScore }) => ({
              home,
              away,
              homeScore,
              awayScore,
            })
          ).filter(
            (match) =>
              teamKeys.has(normalizeFixtureClubName(match.home)) &&
              teamKeys.has(normalizeFixtureClubName(match.away))
          ),
          defaultZone: competition,
        });
        return [competition, rows] as const;
      })
    )
      .then((rows) => {
        if (active) {
          const nextRows: Record<"ucl" | "uel" | "uecl", StandingRow[]> = {
            ucl: [],
            uel: [],
            uecl: [],
          };
          for (const [competition, standings] of rows) {
            nextRows[competition] = standings;
          }
          setContinentalRows(nextRows);
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message =
          error instanceof Error ? error.message : String(error);
        console.error("Could not calculate continental standings with Rust.", error);
        setContinentalCalculationError(message);
      })
      .finally(() => {
        if (active) setContinentalCalculationLoading(false);
      });
    return () => {
      active = false;
    };
  }, [europeanCompetitionTeams, leagueStandingsVersion]);
  const uclRows = continentalRows.ucl;
  const uelRows = continentalRows.uel;
  const ueclRows = continentalRows.uecl;
  const activeCupName = subTab.startsWith("cup:") ? subTab.slice(4) : "FA Cup";
  const cupId: CupCompetitionId =
    /carabao|efl/i.test(activeCupName)
      ? "efl_cup"
      : /fa cup/i.test(activeCupName)
        ? "fa_cup"
        : "domestic_cup";
  const cupRules = getCupRules(
    cupId,
    activeCupName,
    activeDivision?.teams.length ?? 18
  );
  useEffect(() => {
    const refreshLeagueStandings = () =>
      setLeagueStandingsVersion((version) => version + 1);
    window.addEventListener(
      LEAGUE_STANDINGS_UPDATED_EVENT,
      refreshLeagueStandings
    );
    return () =>
      window.removeEventListener(
        LEAGUE_STANDINGS_UPDATED_EVENT,
        refreshLeagueStandings
      );
  }, []);
  useEffect(() => {
    const refreshPlayoffBracket = () =>
      setPlayoffVersion((version) => version + 1);
    window.addEventListener(
      PLAYOFF_FIXTURES_UPDATED_EVENT,
      refreshPlayoffBracket
    );
    return () =>
      window.removeEventListener(
        PLAYOFF_FIXTURES_UPDATED_EVENT,
        refreshPlayoffBracket
      );
  }, []);
  useEffect(() => {
    const refreshCupBracket = () =>
      setCupVersion((version) => version + 1);
    window.addEventListener(CUP_DRAW_UPDATED_EVENT, refreshCupBracket);
    return () =>
      window.removeEventListener(CUP_DRAW_UPDATED_EVENT, refreshCupBracket);
  }, []);
  const cupRounds = useMemo<BracketRound[]>(
    () =>
      cupRules.rounds.map((round) => ({
        name:
          cupId === "domestic_cup"
            ? round.name
            : dict[
                `${cupId === "fa_cup" ? "cupFaRound" : "cupEflRound"}${round.round}`
              ] ?? round.name,
        matches: getStoredCupDraw(cupId, round.round).map((match, matchIndex) => ({
          id: match.id,
          home: match.home,
          away: match.away,
          isBye: match.isBye,
          score: match.score ?? getRecordedFixtureResult(match.id)?.score,
          firstLegScore: match.firstLegScore,
          secondLegScore: match.secondLegScore,
          date: match.isBye
            ? undefined
            : getCupMatchFixtureDate(
                cupId,
                round.round,
                matchIndex,
                1,
                getSeasonStartYear(currentDate)
              ),
          secondLegDate:
            !match.isBye && getCupRoundLegCount(cupId, round.round) === 2
              ? getCupMatchFixtureDate(
                  cupId,
                  round.round,
                  matchIndex,
                  2,
                  getSeasonStartYear(currentDate)
                )
              : undefined,
        })),
      })),
    [cupId, cupRules, cupVersion, currentDate, t]
  );

  const tabs: { key: string; label: string }[] = [
    { key: "league", label: selectedLeague },
    { key: "other-leagues", label: dict.otherLeague ?? "Other League" },
    ...(movementRules && movementRules.playoffPositions.length > 0
      ? [{ key: "playoff", label: dict.playoffTab ?? "Playoffs" }]
      : []),
    { key: "ucl", label: "UCL" },
    { key: "uel", label: "UEL" },
    { key: "uecl", label: "UECL" },
    ...domesticCups.map((cup) => ({ key: `cup:${cup}`, label: cup })),
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-menu border border-hairline bg-surface p-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
          <div className="relative flex flex-wrap gap-1.5">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                aria-haspopup={
                  tab.key === "other-leagues" ? "dialog" : undefined
                }
                disabled={
                  tab.key === "other-leagues" &&
                  (allLeagueTeamsLoading ||
                    Boolean(allLeagueTeamsError) ||
                    allLeagueTeams.length === 0)
                }
                onClick={() => {
                  if (tab.key === "league") {
                    setSubTab("league");
                    setLeagueMenuOpen((o) => !o);
                  } else if (tab.key === "other-leagues") {
                    setLeagueMenuOpen(false);
                    setOtherLeaguePickerOpen(true);
                  } else {
                    setSubTab(tab.key);
                    setLeagueMenuOpen(false);
                  }
                }}
                className={`cursor-pointer rounded-menu px-3 py-1.5 text-xs font-semibold transition ${
                  subTab === tab.key
                    ? "bg-accent text-canvas"
                    : "border border-hairline bg-elevated text-ink-muted hover:text-ink"
                }`}
              >
                {tab.label}
                {tab.key === "league" && " ▾"}
              </button>
            ))}

            {leagueMenuOpen && (
              <div className="absolute left-0 top-full z-30 mt-1.5 w-60 rounded-menu border border-hairline bg-surface p-1.5 shadow-2xl">
                <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                  {dict.countryDivisions ?? `${selectedCountry} Divisions`}
                </div>
                {countryDivisions.map((div) => (
                  <button
                    key={div.name}
                    type="button"
                    onClick={() => {
                      setSelectedLeague(div.name);
                      setSubTab("league");
                      setLeagueMenuOpen(false);
                    }}
                    className={`flex w-full cursor-pointer items-center justify-between rounded px-2.5 py-1.5 text-left text-xs transition ${
                      selectedLeague === div.name
                        ? "bg-accent/20 font-bold text-accent-bright"
                        : "text-ink hover:bg-elevated"
                    }`}
                  >
                    <span>{div.name}</span>
                    <span className="rounded bg-elevated px-1.5 py-0.5 text-[10px] text-ink-muted">
                      {dict.divisionShort ?? "Div"} {div.tier}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
          {allLeagueTeamsError && (
            <p className="mt-2 w-full text-xs text-red-300" role="alert">
              {dict.otherLeagueLoadError ??
                "Could not load teams across all leagues."}
            </p>
          )}
          <h2 className="text-xs font-bold uppercase tracking-wider text-ink-muted">
            {t.standings}
          </h2>
        </div>

        {subTab === "league" && teamsLoading && (
          <p className="py-6 text-center text-sm text-ink-muted" role="status">
            {dict.loadingLeagueTeams ?? "Loading league teams from database…"}
          </p>
        )}
        {subTab === "league" && teamsError && (
          <p className="py-6 text-center text-sm text-red-300" role="alert">
            {teamsError}
          </p>
        )}
        {subTab === "league" && leagueCalculationLoading && (
          <p className="py-6 text-center text-sm text-ink-muted" role="status">
            {dict.standingsCalculating ?? "Calculating standings..."}
          </p>
        )}
        {subTab === "league" && leagueCalculationError && (
          <p className="py-6 text-center text-sm text-red-300" role="alert">
            {leagueCalculationError}
          </p>
        )}
        {subTab === "league" && !teamsLoading && !teamsError && !activeDivision && (
          <p className="py-6 text-center text-sm text-ink-muted" role="status">
            {dict.noCountryLeagueTeams ??
              `No ${selectedCountry} league teams were found in the database.`}
          </p>
        )}
        {subTab === "league" &&
          !teamsLoading &&
          !teamsError &&
          !leagueCalculationLoading &&
          !leagueCalculationError &&
          activeDivision && (
          <StandingsTable
            rows={leagueRows}
            userClubName={userClubName}
            promotedClubs={promotedClubs}
            relegatedClubs={relegatedClubs}
          />
        )}
        {subTab === "playoff" &&
          movementRules &&
          !leagueCalculationLoading &&
          !leagueCalculationError && (
          <PromotionPlayoffPage
            leagueName={selectedLeague}
            rows={leagueRows}
            playoffPositions={movementRules.playoffPositions}
            automaticPromotionPositions={movementRules.automaticPromotionPositions}
            teamCount={movementRules.teamCount}
            fixtures={playoffFixtures}
            userClubName={userClubName}
          />
        )}
        {["ucl", "uel", "uecl"].includes(subTab) &&
          (teamsLoading ||
            competitionTeamsLoading ||
            continentalCalculationLoading) && (
            <p className="py-6 text-center text-sm text-ink-muted" role="status">
              {dict.loadingLeagueTeams ?? "Loading competition teams from database…"}
            </p>
          )}
        {["ucl", "uel", "uecl"].includes(subTab) &&
          !teamsLoading &&
          !competitionTeamsLoading &&
          (teamsError ||
            competitionTeamsError ||
            continentalCalculationError) && (
            <p className="py-6 text-center text-sm text-red-300" role="alert">
              {teamsError ??
                competitionTeamsError ??
                continentalCalculationError}
            </p>
          )}
        {subTab === "ucl" &&
          !teamsLoading &&
          !competitionTeamsLoading &&
          !continentalCalculationLoading &&
          !teamsError &&
          !competitionTeamsError && (
            <ContinentalStandingsPage
              key={subTab}
              competition="ucl"
              rows={uclRows}
              userClubName={userClubName}
              currentDate={currentDate}
            />
          )}
        {subTab === "uel" &&
          !teamsLoading &&
          !competitionTeamsLoading &&
          !continentalCalculationLoading &&
          !teamsError &&
          !competitionTeamsError && (
            <ContinentalStandingsPage
              key={subTab}
              competition="uel"
              rows={uelRows}
              userClubName={userClubName}
              currentDate={currentDate}
            />
          )}
        {subTab === "uecl" &&
          !teamsLoading &&
          !competitionTeamsLoading &&
          !continentalCalculationLoading &&
          !teamsError &&
          !competitionTeamsError && (
            <ContinentalStandingsPage
              key={subTab}
              competition="uecl"
              rows={ueclRows}
              userClubName={userClubName}
              currentDate={currentDate}
            />
          )}
        {subTab.startsWith("cup:") && (
          <CupBracketView
            rounds={cupRounds}
            userClubName={userClubName}
            emptyMessage={dict.cupDrawNotMade ?? "Draw not made yet."}
          />
        )}
      </div>
      {otherLeaguePickerOpen && (
        <CountryPickerModal
          isId={getActiveLang() === "id"}
          countries={availableCountries}
          selectedCountry={selectedCountry}
          translate={(name) => name}
          hideUnavailableCountries
          onSelect={(country) => {
            setSelectedCountry(country);
            setSelectedLeague("");
            setSubTab("league");
            setLeagueMenuOpen(false);
          }}
          onClose={() => setOtherLeaguePickerOpen(false)}
        />
      )}
    </div>
  );
}
