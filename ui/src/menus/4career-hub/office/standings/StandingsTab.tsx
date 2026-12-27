import { useState, useMemo, useEffect } from "react";
import { useTranslation } from "../../../../i18n/useTranslation";
import {
  LEAGUE_STANDINGS_UPDATED_EVENT,
  getLeagueStandings,
  getContinentalStandings,
  type BracketRound,
} from "./standingsData";
import {
  getCupMatchFixtureDate,
  getSeasonStartYear,
  getRecordedFixtureResult,
} from "../fixtures/fixturesData";
import { getCupRoundLegCount } from "../fixtures/cupSchedule";
import { StandingsTable } from "./StandingsTable";
import { CupBracketView } from "./CupBracketView";
import {
  EFL_CUP_RULES,
  FA_CUP_RULES,
  type EnglandCupId,
} from "../../../../competitionLogic/england/rulesLogic";
import {
  CUP_DRAW_UPDATED_EVENT,
  getStoredCupDraw,
} from "../cup_draw/cupDrawLogic";

type StandingsSubTab = "league" | "ucl" | "uel" | "uecl" | "cup";

interface DatabaseLeagueTeam {
  country: string;
  league: string;
  tier: number;
  club_name: string;
}

interface StandingsTabProps {
  careerTeams: DatabaseLeagueTeam[];
  currentDate?: string;
  team?: {
    name?: string;
    club_name?: string;
    league?: string;
    cup_competitions?: string;
  } | null;
}

export function StandingsTab({
  careerTeams,
  team,
  currentDate = "2026-07-01",
}: StandingsTabProps) {
  const t = useTranslation("career-hub");
  const [subTab, setSubTab] = useState<string>("league");

  const leagueName = team?.league ?? "Premier League";
  const [selectedLeague, setSelectedLeague] = useState<string>(leagueName);
  const [leagueMenuOpen, setLeagueMenuOpen] = useState(false);
  const teamsLoading = careerTeams.length === 0;
  const teamsError = teamsLoading
    ? "Career league teams are not available."
    : null;
  const [leagueStandingsVersion, setLeagueStandingsVersion] = useState(0);

  const countryDivisions = useMemo(() => {
    const divisions = new Map<
      string,
      { name: string; tier: number; teams: string[] }
    >();
    for (const row of careerTeams) {
      if (row.country !== "England" || !row.league || !row.club_name) continue;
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
  }, [careerTeams]);

  useEffect(() => {
    if (countryDivisions.length === 0) return;
    const preferredLeague = team?.league;
    if (preferredLeague && countryDivisions.some((d) => d.name === preferredLeague)) {
      setSelectedLeague(preferredLeague);
    } else if (!countryDivisions.some((d) => d.name === selectedLeague)) {
      setSelectedLeague(countryDivisions[0].name);
    }
  }, [countryDivisions, team?.league]);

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
  const premierLeagueTeams = useMemo(
    () =>
      countryDivisions.find((division) => division.name === "Premier League")
        ?.teams ?? [],
    [countryDivisions]
  );
  const leagueRows = useMemo(
    () =>
      getLeagueStandings(
        activeDivision?.teams ?? [],
        activeDivision?.name ?? selectedLeague
      ),
    [activeDivision, leagueStandingsVersion]
  );
  const uclRows = useMemo(
    () => getContinentalStandings("ucl", premierLeagueTeams),
    [premierLeagueTeams, leagueStandingsVersion]
  );
  const uelRows = useMemo(
    () => getContinentalStandings("uel", premierLeagueTeams),
    [premierLeagueTeams, leagueStandingsVersion]
  );
  const ueclRows = useMemo(
    () => getContinentalStandings("uecl", premierLeagueTeams),
    [premierLeagueTeams, leagueStandingsVersion]
  );
  const [cupVersion, setCupVersion] = useState(0);
  const activeCupName = subTab.startsWith("cup:") ? subTab.slice(4) : "FA Cup";
  const cupId: EnglandCupId =
    /carabao|efl/i.test(activeCupName) ? "efl_cup" : "fa_cup";
  const cupRules = cupId === "efl_cup" ? EFL_CUP_RULES : FA_CUP_RULES;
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
          dict[
            `${cupId === "fa_cup" ? "cupFaRound" : "cupEflRound"}${round.round}`
          ] ?? round.name,
        matches: getStoredCupDraw(cupId, round.round).map((match, matchIndex) => ({
          id: match.id,
          home: match.home,
          away: match.away,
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
                onClick={() => {
                  if (tab.key === "league") {
                    setSubTab("league");
                    setLeagueMenuOpen((o) => !o);
                  } else {
                    setSubTab(tab.key);
                    setLeagueMenuOpen(false);
                  }
                }}
                className={`cursor-pointer rounded-menu px-3 py-1.5 text-xs font-semibold transition ${
                  subTab === tab.key
                    ? "bg-accent text-white"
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
                  England Divisions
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
                      Div {div.tier}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-ink-muted">
            {t.standings}
          </h2>
        </div>

        {subTab === "league" && teamsLoading && (
          <p className="py-6 text-center text-sm text-ink-muted" role="status">
            Loading league teams from database…
          </p>
        )}
        {subTab === "league" && teamsError && (
          <p className="py-6 text-center text-sm text-red-300" role="alert">
            {teamsError}
          </p>
        )}
        {subTab === "league" && !teamsLoading && !teamsError && !activeDivision && (
          <p className="py-6 text-center text-sm text-ink-muted" role="status">
            No English league teams were found in the database.
          </p>
        )}
        {subTab === "league" && !teamsLoading && !teamsError && activeDivision && (
          <StandingsTable rows={leagueRows} userClubName={userClubName} />
        )}
        {subTab === "ucl" && (
          <StandingsTable rows={uclRows} userClubName={userClubName} />
        )}
        {subTab === "uel" && (
          <StandingsTable rows={uelRows} userClubName={userClubName} />
        )}
        {subTab === "uecl" && (
          <StandingsTable rows={ueclRows} userClubName={userClubName} />
        )}
        {subTab.startsWith("cup:") && (
          <CupBracketView
            rounds={cupRounds}
            userClubName={userClubName}
            emptyMessage={dict.cupDrawNotMade ?? "Draw not made yet."}
          />
        )}
      </div>
    </div>
  );
}
