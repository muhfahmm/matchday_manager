import { useState, useMemo, useEffect } from "react";
import { useTranslation } from "../../../../i18n/useTranslation";
import {
  COUNTRY_LEAGUES,
  EPL_TEAMS,
  getLeagueStandings,
  getContinentalStandings,
  type BracketRound,
} from "./standingsData";
import { getRecordedFixtureResult } from "../fixtures/fixturesData";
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

interface StandingsTabProps {
  team?: {
    name?: string;
    club_name?: string;
    league?: string;
    cup_competitions?: string;
  } | null;
}

export function StandingsTab({ team }: StandingsTabProps) {
  const t = useTranslation("career-hub");
  const [subTab, setSubTab] = useState<string>("league");

  const leagueName = team?.league ?? "Premier League";
  const countryDivisions = COUNTRY_LEAGUES.England;
  const [selectedLeague, setSelectedLeague] = useState<string>(leagueName);
  const [leagueMenuOpen, setLeagueMenuOpen] = useState(false);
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
    countryDivisions.find((d) => d.name === selectedLeague) ?? countryDivisions[0];
  const leagueRows = useMemo(
    () => getLeagueStandings(activeDivision?.teams ?? EPL_TEAMS),
    [activeDivision]
  );
  const uclRows = useMemo(() => getContinentalStandings("ucl"), []);
  const uelRows = useMemo(() => getContinentalStandings("uel"), []);
  const ueclRows = useMemo(() => getContinentalStandings("uecl"), []);
  const [cupVersion, setCupVersion] = useState(0);
  const activeCupName = subTab.startsWith("cup:") ? subTab.slice(4) : "FA Cup";
  const cupId: EnglandCupId =
    /carabao|efl/i.test(activeCupName) ? "efl_cup" : "fa_cup";
  const cupRules = cupId === "efl_cup" ? EFL_CUP_RULES : FA_CUP_RULES;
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
        matches: getStoredCupDraw(cupId, round.round).map((match) => ({
          id: match.id,
          home: match.home,
          away: match.away,
          score: getRecordedFixtureResult(match.id)?.score,
        })),
      })),
    [cupId, cupRules, cupVersion, t]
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

        {subTab === "league" && (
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
