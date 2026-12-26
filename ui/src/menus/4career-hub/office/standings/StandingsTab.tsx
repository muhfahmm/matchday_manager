import { useState, useMemo } from "react";
import { useTranslation } from "../../../../i18n/useTranslation";
import {
  getLeagueStandings,
  getContinentalStandings,
  generateDomesticCupBracket,
  simulateNextCupRound,
} from "./standingsData";
import { generateLeagueFixtures } from "../fixtures/fixturesData";
import { StandingsTable } from "./StandingsTable";
import { CupBracketView } from "./CupBracketView";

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

  const leagueRows = useMemo(() => getLeagueStandings(), []);
  const uclRows = useMemo(() => getContinentalStandings("ucl"), []);
  const uelRows = useMemo(() => getContinentalStandings("uel"), []);
  const ueclRows = useMemo(() => getContinentalStandings("uecl"), []);
  const [cupVersion, setCupVersion] = useState(0);
  const activeCupName = subTab.startsWith("cup:") ? subTab.slice(4) : "FA Cup";
  const firstCupPairing = useMemo(() => {
    const all = generateLeagueFixtures(
      userClubName ?? "Man City",
      leagueName,
      team?.cup_competitions
    );
    const firstCup =
      all.find(
        (f) =>
          f.comp === "cup" &&
          f.compName.toLowerCase() === activeCupName.toLowerCase()
      ) ?? all.find((f) => f.comp === "cup");
    return firstCup ? { home: firstCup.homeTeam, away: firstCup.awayTeam } : null;
  }, [userClubName, leagueName, team?.cup_competitions, activeCupName]);
  const cupRounds = useMemo(
    () => generateDomesticCupBracket(undefined, firstCupPairing, activeCupName),
    [cupVersion, firstCupPairing, activeCupName]
  );

  const tabs: { key: string; label: string }[] = [
    { key: "league", label: leagueName },
    { key: "ucl", label: "UCL" },
    { key: "uel", label: "UEL" },
    { key: "uecl", label: "UECL" },
    ...domesticCups.map((cup) => ({ key: `cup:${cup}`, label: cup })),
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-menu border border-hairline bg-surface p-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
          <div className="flex flex-wrap gap-1.5">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSubTab(tab.key)}
                className={`cursor-pointer rounded-menu px-3 py-1.5 text-xs font-semibold transition ${
                  subTab === tab.key
                    ? "bg-accent text-white"
                    : "border border-hairline bg-elevated text-ink-muted hover:text-ink"
                }`}
              >
                {tab.label}
              </button>
            ))}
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
          <div className="space-y-3">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  simulateNextCupRound(undefined, activeCupName);
                  setCupVersion((v) => v + 1);
                }}
                className="cursor-pointer rounded-menu bg-accent px-3 py-1.5 text-xs font-bold text-white hover:bg-accent-bright"
              >
                Simulasikan Babak Berikutnya
              </button>
            </div>
            <CupBracketView rounds={cupRounds} userClubName={userClubName} />
          </div>
        )}
      </div>
    </div>
  );
}
