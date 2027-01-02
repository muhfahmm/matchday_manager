import { useState, useMemo, useEffect } from "react";
import { LeagueClubActionsMenu } from "../../../../../components/LeagueClubActionsMenu";
import { useTranslation } from "../../../../../i18n/useTranslation";
import {
  careerStorage,
  flushCareerStorage,
  getCareerStorageRevision,
  initializeCareerStorage,
} from "../../../careerStorage.ts";
import { getOfficeRequest } from "../../officeRequestCache";
import {
  applyEuropeanCupWinnerZones,
  LEAGUE_STANDINGS_UPDATED_EVENT,
  getLeagueStandings,
  getDomesticCupNamesForLeague,
  hasSecondDivision,
  type ContinentalCompetitionTeam,
  type BracketRound,
  type StandingRow,
} from "../shared/standingsData";
import {
  getCupMatchFixtureDate,
  getLeaguePlayoffFixtures,
  getSeasonEndDate,
  getSeasonStartYear,
  getRecordedFixtureResult,
  getRecordedLeagueResults,
  getRecordedContinentalResults,
  getOtherMatchesForDate,
  getUserResultsVersion,
  normalizeFixtureClubName,
  PLAYOFF_FIXTURES_UPDATED_EVENT,
  type FixtureItem,
} from "../../fixtures/fixturesData";
import {
  calculateStandings,
  type RustStandingRow,
} from "../../../../../backend/rustBackend";
import {
  getCupRoundLegCount,
  shiftCupScheduleDate,
} from "../../fixtures/cupSchedule";
import { StandingsTable } from "./StandingsTable";
import { ContinentalStandingsPage } from "../continental/ContinentalStandingsPage";
import { CupBracketView } from "../shared/CupBracketView";
import { PromotionPlayoffPage } from "./PromotionPlayoffPage";
import { PROMOTION_RELEGATION_RULES } from "../../../../../competitionLogic/england/promotionRelegationRules";
import { CountryPickerModal } from "../../../../2team-picker/CountryPickerModal";
import { getActiveLang } from "../../../../../i18n/useTranslation";
import {
  EFL_CUP_RULES,
  FA_CUP_RULES,
  getDomesticCupRules,
  type CupCompetitionId,
} from "../../../../../competitionLogic/england/rulesLogic";
import type { CupDrawTeamRosterEntry } from "../../cup_draw/cupDrawLogic";
import {
  getEuropeanAssociationProfile,
  type EuropeanQualificationEntries,
} from "../../../../../competitionLogic/europe/europeanSlotsLogic";
import {
  CUP_DRAW_UPDATED_EVENT,
  getStoredCupDraw,
} from "../../cup_draw/cupDrawLogic";
import { simulateDomesticCupBracket } from "../../cup_draw/domesticCupBracketSimulation";
import { getTransferWindow } from "../../../transfers/transferStore";
import {
  StandingsClubPage,
  type StandingsClubInfo,
  type StandingsClubPageView,
  type StandingsClubFixture,
} from "./StandingsClubPage";
import { SeasonChampionsView } from "../../fixtures/champions_history_page/SeasonChampionsView";
import {
  isCompleteLeagueTable,
  loadSeasonChampionRecords,
  saveSeasonChampionRecords,
} from "../../fixtures/champions_history_page/seasonChampions";

type StandingsSubTab = "league" | "ucl" | "uel" | "uecl" | "cup";

interface DatabaseLeagueTeam {
  id?: string;
  country: string;
  league: string;
  tier: number;
  club_name: string;
  shortname?: string;
  ovr?: number;
  stadium_name?: string;
  stadium_capacity?: string;
  founded?: number;
  based_city?: string;
  nickname?: string;
  reputation_label?: string;
  board_expectation?: string;
  cup_competitions?: string;
}

interface StandingsTabProps {
  saveId: string;
  careerStartDate: string;
  careerTeams: DatabaseLeagueTeam[];
  allLeagueTeams: DatabaseLeagueTeam[];
  allLeagueTeamsLoading: boolean;
  allLeagueTeamsError: string | null;
  careerTeamsLoading: boolean;
  careerTeamsError: string | null;
  europeanTeamRoster: CupDrawTeamRosterEntry[];
  europeanQualificationEntries: EuropeanQualificationEntries | null;
  europeanTeamRosterLoading: boolean;
  europeanTeamRosterError: string | null;
  userFixtures: FixtureItem[];
  isSecondSeason: boolean;
  currentDate?: string;
  team?: {
    country?: string;
    name?: string;
    club_name?: string;
    league?: string;
    cup_competitions?: string;
  } | null;
  onNavigateCareerTab?: (tab: "transfers") => void;
  onOpenSquadSection?: (section: "squad_hub" | "team_management") => void;
  onNavigateOfficeSection?: (section: "budget" | "objectives") => void;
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

function pinnedClubKey(clubName: string): string {
  return normalizeFixtureClubName(clubName);
}

function zoneLabel(zone: StandingRow["zone"], dict: Record<string, string>) {
  if (!zone) return undefined;
  const keys: Record<NonNullable<StandingRow["zone"]>, string> = {
    ucl: "clubZoneUcl",
    ucl_playoff: "clubZoneUclPlayoff",
    ucl_qualifying: "clubZoneUclQualifying",
    uel: "clubZoneUel",
    uel_qualifying: "clubZoneUelQualifying",
    uecl: "clubZoneUecl",
    uecl_playoff: "clubZoneUeclPlayoff",
    uecl_qualifying: "clubZoneUeclQualifying",
    promotion: "clubZonePromotion",
    promotion_playoff: "clubZonePromotionPlayoff",
    relegation: "clubZoneRelegation",
  };
  return dict[keys[zone]] ?? zone.replace(/_/g, " ");
}

export function StandingsTab({
  saveId,
  careerStartDate,
  careerTeams,
  allLeagueTeams,
  allLeagueTeamsLoading,
  allLeagueTeamsError,
  careerTeamsLoading,
  careerTeamsError,
  europeanTeamRoster,
  europeanQualificationEntries,
  europeanTeamRosterLoading,
  europeanTeamRosterError,
  userFixtures,
  isSecondSeason,
  team,
  currentDate = "2026-07-01",
  onNavigateCareerTab,
  onOpenSquadSection,
  onNavigateOfficeSection,
}: StandingsTabProps) {
  const t = useTranslation("career-hub");
  const [subTab, setSubTab] = useState<string>("league");
  const [showSeasonChampions, setShowSeasonChampions] = useState(false);
  const seasonStartYear = getSeasonStartYear(currentDate);
  const saveRevision = getCareerStorageRevision(saveId) ?? 0;
  const resultsRevision = getUserResultsVersion();

  const leagueName = team?.league ?? "Premier League";
  const homeCountry = team?.country ?? "England";
  const [selectedLeague, setSelectedLeague] = useState<string>(leagueName);
  const [selectedCountry, setSelectedCountry] = useState(
    homeCountry
  );
  const [leagueMenuOpen, setLeagueMenuOpen] = useState(false);
  const [otherLeaguePickerOpen, setOtherLeaguePickerOpen] = useState(false);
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
  const competitionTeams = useMemo<ContinentalCompetitionTeam[]>(
    () =>
      europeanTeamRoster.map((club) => ({
        club_name: club.club_name,
        ucl: club.ucl === true,
        uel: club.uel === true,
        uecl: club.uecl === true,
      })),
    [europeanTeamRoster]
  );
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
  const [clubMenu, setClubMenu] = useState<{
    x: number;
    y: number;
    club: StandingsClubInfo;
    row: StandingRow;
  } | null>(null);
  const [clubPage, setClubPage] = useState<{
    club: StandingsClubInfo;
    row: StandingRow;
    view: StandingsClubPageView;
  } | null>(null);
  const [pinnedClubNames, setPinnedClubNames] = useState<Set<string>>(
    () => new Set()
  );
  const [pinsLoadedForSave, setPinsLoadedForSave] = useState<string | null>(
    null
  );
  const [clubActionFeedback, setClubActionFeedback] = useState<string | null>(
    null
  );

  useEffect(() => {
    setSelectedCountry(homeCountry);
    setSelectedLeague(leagueName);
  }, [homeCountry, leagueName]);

  useEffect(() => {
    let active = true;
    const getSeasonMovements = window.matchdayApi?.getSeasonMovements;
    if (!saveId || !getSeasonMovements) {
      setSeasonMovements([]);
      return () => {
        active = false;
      };
    }
    void getOfficeRequest(
      saveId,
      saveRevision,
      `season-movements:${seasonStartYear - 1}`,
      () => getSeasonMovements({ saveId, seasonYear: seasonStartYear - 1 })
    )
      .then((movements) => {
        if (active) setSeasonMovements(movements);
      })
      .catch((error: unknown) => {
        if (!active) return;
        console.error("Could not load season movements.", error);
        setSeasonMovements([]);
      });
    return () => {
      active = false;
    };
  }, [saveId, saveRevision, seasonStartYear]);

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
    const fallbackCupCompetitions =
      selectedCountry === homeCountry ? team?.cup_competitions : undefined;
    return getDomesticCupNamesForLeague(
      allLeagueTeams,
      selectedCountry,
      selectedLeague,
      fallbackCupCompetitions
    );
  }, [
    allLeagueTeams,
    homeCountry,
    selectedCountry,
    selectedLeague,
    team?.cup_competitions,
  ]);

  const userClubName = team?.club_name ?? team?.name;
  const dict = t as unknown as Record<string, string>;

  const activeDivision =
    countryDivisions.find((d) => d.name === selectedLeague);
  const teamDirectory = useMemo(
    () =>
      (selectedCountry === homeCountry ? careerTeams : allLeagueTeams).filter(
        (club) =>
          club.country === selectedCountry &&
          club.league === selectedLeague &&
          Boolean(club.club_name)
      ),
    [
      allLeagueTeams,
      careerTeams,
      homeCountry,
      selectedCountry,
      selectedLeague,
    ]
  );
  const getClubInfo = (clubName: string): StandingsClubInfo => {
    const club = teamDirectory.find(
      (candidate) =>
        normalizeFixtureClubName(candidate.club_name) ===
        normalizeFixtureClubName(clubName)
    );
    return {
      id: club?.id,
      country: club?.country ?? selectedCountry,
      league: club?.league ?? selectedLeague,
      tier: club?.tier ?? activeDivision?.tier ?? 1,
      club_name: club?.club_name ?? clubName,
      shortname: club?.shortname,
      ovr: club?.ovr,
      stadium_name: club?.stadium_name,
      stadium_capacity: club?.stadium_capacity,
      founded: club?.founded,
      based_city: club?.based_city,
      nickname: club?.nickname,
      reputation_label: club?.reputation_label,
      board_expectation: club?.board_expectation,
    };
  };
  const pinnedStorageKey = `matchday_standings_watchlist_v1:${saveId}`;

  useEffect(() => {
    let active = true;
    let loadedClubs = new Set<string>();
    void initializeCareerStorage(saveId)
      .then(() => {
        if (!active) return;
        try {
          const stored = careerStorage.getItem(pinnedStorageKey);
          if (stored) {
            const parsed: unknown = JSON.parse(stored);
            if (
              !Array.isArray(parsed) ||
              !parsed.every((clubName) => typeof clubName === "string")
            ) {
              throw new Error("Saved standings watchlist must be an array of names.");
            }
            loadedClubs = new Set(parsed.map(pinnedClubKey));
          }
          setPinnedClubNames(loadedClubs);
          setPinsLoadedForSave(saveId);
        } catch (error) {
          console.error("Could not load the standings watchlist.", error);
          setClubActionFeedback(
            dict.clubWatchlistLoadError ??
              "Could not load the saved club watchlist."
          );
          setPinsLoadedForSave(null);
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        console.error("Could not initialize career storage.", error);
        setClubActionFeedback(
          error instanceof Error
            ? error.message
            : "Could not initialize career storage."
        );
        setPinsLoadedForSave(null);
      });
    return () => {
      active = false;
    };
  }, [dict.clubWatchlistLoadError, pinnedStorageKey, saveId]);

  useEffect(() => {
    if (pinsLoadedForSave !== saveId) return;
    try {
      careerStorage.setItem(
        pinnedStorageKey,
        JSON.stringify([...pinnedClubNames])
      );
    } catch (error) {
      console.error("Could not save the standings watchlist.", error);
      setClubActionFeedback(
        dict.clubWatchlistSaveError ??
          "Could not save the club watchlist."
      );
    }
  }, [
    dict.clubWatchlistSaveError,
    pinnedClubNames,
    pinnedStorageKey,
    pinsLoadedForSave,
    saveId,
  ]);
  useEffect(() => {
    if (!clubActionFeedback) return;
    const timeout = window.setTimeout(
      () => setClubActionFeedback(null),
      3000
    );
    return () => window.clearTimeout(timeout);
  }, [clubActionFeedback]);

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
    if (teams.length === 0) {
      setLeagueRows([]);
      setLeagueCalculationLoading(false);
      setLeagueCalculationError(null);
      return () => {
        active = false;
      };
    }
    setLeagueCalculationLoading(true);
    setLeagueCalculationError(null);
    const zonesByPosition: Record<number, string> = {};
    for (const row of localLeagueRows) {
      if (row.zone) zonesByPosition[row.pos] = row.zone;
    }
    const standingsInput = {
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
    };
    void getOfficeRequest(
      saveId,
      saveRevision,
      `standings-league:${seasonStartYear}:${selectedCountry}:${selectedLeague}:${resultsRevision}:${leagueStandingsVersion}:${Object.values(zonesByPosition).join(",")}`,
      () => calculateStandings(standingsInput)
    )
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
    resultsRevision,
    saveId,
    saveRevision,
    seasonStartYear,
    selectedCountry,
    selectedLeague,
  ]);
  useEffect(() => {
    const teams = activeDivision?.teams ?? [];
    if (
      currentDate < getSeasonEndDate(seasonStartYear) ||
      leagueCalculationLoading ||
      leagueCalculationError ||
      !teams.length ||
      !isCompleteLeagueTable(leagueRows, teams.length) ||
      !leagueRows[0]?.club
    ) {
      return;
    }

    const competitionSlug = (value: string) =>
      value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const competitionId =
      `league:${competitionSlug(selectedCountry)}:${competitionSlug(selectedLeague)}`;
    const champion = leagueRows[0].club;
    try {
      const existing = loadSeasonChampionRecords(careerStorage, saveId).find(
        (record) =>
          record.seasonYear === seasonStartYear &&
          record.competitionId === competitionId
      );
      if (existing?.championClub === champion) return;

      saveSeasonChampionRecords(careerStorage, saveId, [
        {
          seasonYear: seasonStartYear,
          competitionId,
          competitionName: selectedLeague,
          competitionType: "league",
          country: selectedCountry,
          championClub: champion,
        },
      ]);
      void flushCareerStorage().catch((error: unknown) => {
        console.error("Could not persist the completed league champion.", error);
      });
    } catch (error) {
      console.error("Could not archive the completed league champion.", error);
    }
  }, [
    activeDivision,
    currentDate,
    leagueCalculationError,
    leagueCalculationLoading,
    leagueRows,
    saveId,
    seasonStartYear,
    selectedCountry,
    selectedLeague,
  ]);
  const matchdayOneComplete =
    leagueRows.length > 0 && leagueRows.every((row) => row.played >= 1);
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
  const europeanCupWinners = useMemo(() => {
    if (
      selectedCountry !== homeCountry ||
      activeDivision?.tier !== 1 ||
      !getEuropeanAssociationProfile(selectedCountry)
    ) {
      return [];
    }

    const cupCompetitions = domesticCups;
    const winners: Array<{ club: string; competition: "uel" | "uecl" }> = [];

    if (selectedCountry === "England") {
      const profile = getEuropeanAssociationProfile(selectedCountry);
      const cupRoutes = [
        {
          cupName: "FA Cup",
          cupId: "fa_cup" as const,
          rules: FA_CUP_RULES,
          competition: profile?.domesticCupTarget,
        },
        {
          cupName: "Carabao Cup",
          cupId: "efl_cup" as const,
          rules: EFL_CUP_RULES,
          competition: profile?.leagueCupTarget,
        },
      ];
      for (const route of cupRoutes) {
        if (
          !cupCompetitions.some(
            (cupName) =>
              cupName.toLowerCase() === route.cupName.toLowerCase() ||
              (route.cupId === "efl_cup" && /efl cup/i.test(cupName))
          )
        ) {
          continue;
        }
        const finalRound = route.rules.rounds[route.rules.rounds.length - 1];
        const winner = getStoredCupDraw(
          route.cupId,
          finalRound.round,
          getSeasonStartYear(currentDate)
        ).find((match) => Boolean(match.winner))?.winner;
        if (
          winner &&
          (route.competition === "uel" || route.competition === "uecl")
        ) {
          winners.push({ club: winner, competition: route.competition });
        }
      }
    } else {
      const profile = getEuropeanAssociationProfile(selectedCountry);
      const domesticCupName = cupCompetitions[0] ?? "Domestic Cup";
      const domesticCupRules = getDomesticCupRules(
        domesticCupName,
        activeDivision.teams.length
      );
      const finalRound =
        domesticCupRules.rounds[domesticCupRules.rounds.length - 1];
      const winner = getStoredCupDraw(
        "domestic_cup",
        finalRound.round,
        getSeasonStartYear(currentDate)
      ).find((match) => Boolean(match.winner))?.winner;
      if (winner && profile) {
        winners.push({
          club: winner,
          competition: profile.domesticCupTarget,
        });
      }
    }

    return winners;
  }, [
    activeDivision,
    cupVersion,
    homeCountry,
    selectedCountry,
    domesticCups,
  ]);
  const displayedLeagueRows = useMemo(
    () =>
      activeDivision?.tier === 1
        ? applyEuropeanCupWinnerZones(leagueRows, europeanCupWinners)
        : leagueRows,
    [activeDivision?.tier, europeanCupWinners, leagueRows]
  );
  const userStanding = leagueRows.find(
    (row) =>
      userClubName &&
      normalizeFixtureClubName(row.club) ===
        normalizeFixtureClubName(userClubName)
  );
  const isTransferWindowOpen = Boolean(getTransferWindow(currentDate));
  const openClubPanel = (
    club: StandingsClubInfo,
    row: StandingRow,
    view: StandingsClubPageView
  ) => setClubPage({ club, row, view });
  const togglePinnedClub = (clubName: string) => {
    const key = pinnedClubKey(clubName);
    const wasPinned = pinnedClubNames.has(key);
    setPinnedClubNames((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
    setClubActionFeedback(
      wasPinned
        ? dict.clubWatchlistRemoved ?? "Club removed from watchlist."
        : dict.clubWatchlistAdded ?? "Club added to watchlist."
    );
  };
  const copyClubName = (clubName: string) => {
    if (!navigator.clipboard?.writeText) {
      setClubActionFeedback(
        dict.clubCopyUnavailable ?? "Clipboard access is unavailable."
      );
      return;
    }
    void navigator.clipboard
      .writeText(clubName)
      .then(() =>
        setClubActionFeedback(
          dict.clubNameCopied ?? "Club name copied to clipboard."
        )
      )
      .catch((error: unknown) => {
        console.error("Could not copy club name.", error);
        setClubActionFeedback(
          dict.clubCopyFailed ?? "Could not copy club name."
        );
      });
  };
  const clubFixtures = useMemo<StandingsClubFixture[]>(() => {
    if (!clubPage) return [];
    const target = normalizeFixtureClubName(clubPage.club.club_name);
    const fixtures = new Map<string, StandingsClubFixture>();
    const isHomeClub =
      userClubName &&
      normalizeFixtureClubName(userClubName) === target;
    if (isHomeClub) {
      for (const fixture of userFixtures) {
        if (fixture.comp !== "league") continue;
        fixtures.set(fixture.id, {
          id: fixture.id,
          date: fixture.date,
          home: fixture.homeTeam,
          away: fixture.awayTeam,
          score:
            getRecordedFixtureResult(fixture.id)?.score ?? fixture.score,
        });
      }
    } else if (userClubName && activeDivision?.teams.length) {
      for (const userFixture of userFixtures) {
        if (userFixture.comp !== "league") continue;
        const otherMatches = getOtherMatchesForDate(
          userFixture.date,
          userClubName,
          userFixture.opponent,
          false,
          activeDivision.teams
        );
        for (const match of otherMatches) {
          if (
            normalizeFixtureClubName(match.home) !== target &&
            normalizeFixtureClubName(match.away) !== target
          ) {
            continue;
          }
          fixtures.set(match.id, {
            id: match.id,
            date: match.date,
            home: match.home,
            away: match.away,
            score:
              getRecordedFixtureResult(match.id)?.score ?? match.score,
          });
        }
      }
    }
    return [...fixtures.values()].sort(
      (first, second) =>
        first.date.localeCompare(second.date) ||
        first.id.localeCompare(second.id)
    );
  }, [
    activeDivision?.teams,
    clubPage,
    userClubName,
    userFixtures,
  ]);
  const headToHeadFixtures = useMemo<StandingsClubFixture[]>(() => {
    if (!clubPage || !userClubName) return [];
    const target = normalizeFixtureClubName(clubPage.club.club_name);
    return userFixtures
      .filter(
        (fixture) =>
          fixture.comp === "league" &&
          normalizeFixtureClubName(fixture.opponent) === target
      )
      .map((fixture) => ({
        id: fixture.id,
        date: fixture.date,
        home: fixture.homeTeam,
        away: fixture.awayTeam,
        score: getRecordedFixtureResult(fixture.id)?.score ?? fixture.score,
      }));
  }, [clubPage, userClubName, userFixtures]);
  const clubMenuGroups = clubMenu
    ? (() => {
        const { club, row } = clubMenu;
        const isUserClub =
          Boolean(userClubName) &&
          normalizeFixtureClubName(club.club_name) ===
            normalizeFixtureClubName(userClubName ?? "");
        const isPinned = pinnedClubNames.has(
          pinnedClubKey(club.club_name)
        );
        const openPanel = (view: StandingsClubPageView) =>
          openClubPanel(club, row, view);
        const navigationItems = isUserClub
          ? [
              {
                id: "club-profile",
                label: dict.clubViewProfile ?? "View Club Profile",
                tone: "primary" as const,
                onSelect: () => openPanel("profile"),
              },
              {
                id: "squad",
                label: dict.clubOpenSquad ?? "Squad",
                tone: "muted" as const,
                onSelect: () => onOpenSquadSection?.("squad_hub"),
                disabledReason: onOpenSquadSection
                  ? undefined
                  : dict.clubNavigationUnavailable ?? "This destination is unavailable.",
              },
              {
                id: "fixtures",
                label: dict.clubFixturesResults ?? "Fixtures & Results",
                onSelect: () => openPanel("fixtures"),
              },
              {
                id: "tactics",
                label: dict.clubOpenTactics ?? "Tactics",
                onSelect: () => onOpenSquadSection?.("team_management"),
                disabledReason: onOpenSquadSection
                  ? undefined
                  : dict.clubNavigationUnavailable ?? "This destination is unavailable.",
              },
            ]
          : [
              {
                id: "club-profile",
                label: dict.clubViewProfile ?? "View Club Profile",
                tone: "primary" as const,
                onSelect: () => openPanel("profile"),
              },
              {
                id: "squad-tactics",
                label: dict.clubSquadTactics ?? "Squad & Tactics",
                onSelect: () => openPanel("squad"),
              },
              {
                id: "fixtures",
                label: dict.clubFixturesResults ?? "Fixtures & Results",
                onSelect: () => openPanel("fixtures"),
              },
            ];
        const groups = [
          {
            id: "navigation",
            label: dict.clubActionNavigation ?? "Navigation & Info",
            items: navigationItems,
          },
          ...(!isUserClub
            ? [
                {
                  id: "analysis",
                  label: dict.clubActionAnalysis ?? "Analysis & Comparison",
                  items: [
                    {
                      id: "compare",
                      label: (dict.clubCompareWith ?? "Compare with {club}").replace(
                        "{club}",
                        userClubName ?? "your club"
                      ),
                      onSelect: () => openPanel("compare"),
                      disabledReason: userStanding
                        ? undefined
                        : dict.clubComparisonAcrossLeagues ??
                          "Comparison is available for clubs in the same league only.",
                    },
                  ],
                },
                {
                  id: "management",
                  label: dict.clubActionManagement ?? "Management",
                  items: [
                    {
                      id: "transfer-hub",
                      label: dict.clubTransferHub ?? "Make Offer / Transfer Hub",
                      onSelect: onNavigateCareerTab
                        ? () => onNavigateCareerTab("transfers")
                        : undefined,
                      disabledReason: !isTransferWindowOpen
                        ? dict.clubTransferWindowClosed ??
                          "Transfer window closed."
                        : !onNavigateCareerTab
                          ? dict.clubNavigationUnavailable ??
                            "Transfer Hub is unavailable."
                          : undefined,
                    },
                    {
                      id: "friendly",
                      label: dict.clubArrangeFriendly ?? "Arrange Friendly",
                      disabledReason:
                        dict.clubFriendlyUnavailable ??
                        "Friendly scheduling is not available yet.",
                    },
                  ],
                },
              ]
            : [
                {
                  id: "management",
                  label: dict.clubActionManagement ?? "Management",
                  items: [
                    {
                      id: "finances",
                      label: dict.clubFinanceBoard ?? "Finances",
                      onSelect: () => onNavigateOfficeSection?.("budget"),
                      disabledReason: onNavigateOfficeSection
                        ? undefined
                        : dict.clubNavigationUnavailable ??
                          "This destination is unavailable.",
                    },
                    {
                      id: "board",
                      label: dict.clubBoardObjectives ?? "Board Objectives",
                      onSelect: () => onNavigateOfficeSection?.("objectives"),
                      disabledReason: onNavigateOfficeSection
                        ? undefined
                        : dict.clubNavigationUnavailable ??
                          "This destination is unavailable.",
                    },
                    {
                      id: "dynamics",
                      label: dict.clubDynamics ?? "Dynamics",
                      disabledReason:
                        dict.clubDynamicsUnavailable ??
                        "Dynamics view is not available yet.",
                    },
                  ],
                },
              ]),
          {
            id: "utilities",
            label: dict.clubActionUtilities ?? "Utilities",
            items: [
              {
                id: "watchlist",
                label: isPinned
                  ? dict.clubUnpin ?? "Remove from Watchlist"
                  : dict.clubPin ?? "Highlight Row / Pin",
                onSelect: () => togglePinnedClub(club.club_name),
                tone: isPinned ? "muted" as const : "accent" as const,
                disabledReason:
                  pinsLoadedForSave === saveId
                    ? undefined
                    : dict.clubWatchlistLoading ??
                      "Watchlist is not ready yet.",
              },
              {
                id: "copy-name",
                label: dict.clubCopyName ?? "Copy Name",
                onSelect: () => copyClubName(club.club_name),
              },
            ],
          },
        ];
        return groups;
      })()
    : [];
  const europeanCompetitionTeams = competitionTeams;
  const europeanRosterKey = europeanCompetitionTeams
    .map(
      (club) =>
        `${normalizeFixtureClubName(club.club_name)}:${Number(club.ucl)}${Number(club.uel)}${Number(club.uecl)}`
    )
    .join(",");
  useEffect(() => {
    let active = true;
    if (europeanTeamRosterLoading) {
      setContinentalCalculationLoading(true);
      return () => {
        active = false;
      };
    }
    if (europeanTeamRosterError) {
      setContinentalRows({ ucl: [], uel: [], uecl: [] });
      setContinentalCalculationLoading(false);
      setContinentalCalculationError(europeanTeamRosterError);
      return () => {
        active = false;
      };
    }
    if (europeanCompetitionTeams.length === 0) {
      setContinentalRows({ ucl: [], uel: [], uecl: [] });
      setContinentalCalculationLoading(false);
      setContinentalCalculationError(null);
      return () => {
        active = false;
      };
    }
    setContinentalCalculationLoading(true);
    setContinentalCalculationError(null);
    const competitions = ["ucl", "uel", "uecl"] as const;
    const refreshStandings = Promise.all(
      competitions.map(async (competition) => {
        const teams = europeanCompetitionTeams
          .filter((entry) => entry[competition])
          .map((entry) => entry.club_name);
        if (teams.length === 0) {
          return [competition, [] as RustStandingRow[]] as const;
        }
        const teamKeys = new Set(
          teams.map((club) => normalizeFixtureClubName(club))
        );
        const standingsInput = {
          teams,
          matches: getRecordedContinentalResults(competition)
            .map(({ home, away, homeScore, awayScore }) => ({
              home,
              away,
              homeScore,
              awayScore,
            }))
            .filter(
              (match) =>
                teamKeys.has(normalizeFixtureClubName(match.home)) &&
                teamKeys.has(normalizeFixtureClubName(match.away))
            ),
          defaultZone: competition,
        };
        const rows = await getOfficeRequest(
          saveId,
          saveRevision,
          `standings-${competition}:${seasonStartYear}:${resultsRevision}:${leagueStandingsVersion}:${europeanRosterKey}`,
          () => calculateStandings(standingsInput)
        );
        return [competition, rows] as const;
      })
    );
    void refreshStandings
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
  }, [
    europeanCompetitionTeams,
    europeanRosterKey,
    europeanTeamRosterError,
    europeanTeamRosterLoading,
    leagueStandingsVersion,
    resultsRevision,
    saveId,
    saveRevision,
    seasonStartYear,
  ]);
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
  const domesticCupTeams = useMemo(() => {
    const sourceTeams =
      selectedCountry === homeCountry ? careerTeams : allLeagueTeams;
    const teamsByClub = new Map<string, { club_name: string; ovr?: number }>();
    for (const entry of sourceTeams) {
      if (
        entry.country !== selectedCountry ||
        !entry.club_name ||
        teamsByClub.has(entry.club_name)
      ) {
        continue;
      }
      teamsByClub.set(entry.club_name, {
        club_name: entry.club_name,
        ovr: entry.ovr,
      });
    }
    return [...teamsByClub.values()];
  }, [allLeagueTeams, careerTeams, homeCountry, selectedCountry]);
  const domesticCupTwoLegged = useMemo(
    () =>
      !hasSecondDivision(
        [...careerTeams, ...allLeagueTeams],
        selectedCountry
      ),
    [allLeagueTeams, careerTeams, selectedCountry]
  );
  const cupRules = getCupRules(
    cupId,
    activeCupName,
    domesticCupTeams.length || activeDivision?.teams.length || 18
  );
  const seasonYear = seasonStartYear;
  const showDomesticCupSimulation =
    cupId === "domestic_cup" &&
    (selectedCountry !== homeCountry ||
      getStoredCupDraw("domestic_cup", 1, seasonYear).length === 0);
  const domesticCupSimulationRounds = useMemo(
    () =>
      showDomesticCupSimulation
        ? simulateDomesticCupBracket(
            selectedCountry,
            activeCupName,
            seasonYear,
            domesticCupTeams,
            domesticCupTwoLegged
          )
        : [],
    [
      activeCupName,
      domesticCupTeams,
      domesticCupTwoLegged,
      seasonYear,
      selectedCountry,
      showDomesticCupSimulation,
    ]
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
  const cupRounds = useMemo<BracketRound[]>(() => {
    if (showDomesticCupSimulation) {
      return domesticCupSimulationRounds.map(
        ({ roundNumber, name, matches }) => ({
          name,
          matches: matches.map((match, matchIndex) => {
            if (!domesticCupTwoLegged) return match;
            const date = getCupMatchFixtureDate(
              "domestic_cup",
              roundNumber,
              matchIndex,
              1,
              seasonYear
            );
            const scheduledSecondLegDate = getCupMatchFixtureDate(
              "domestic_cup",
              roundNumber,
              matchIndex,
              2,
              seasonYear
            );
            return {
              ...match,
              date,
              secondLegDate:
                scheduledSecondLegDate === date
                  ? shiftCupScheduleDate(date, 21)
                  : scheduledSecondLegDate,
            };
          }),
        })
      );
    }
    return cupRules.rounds.map((round) => ({
        name:
          cupId === "domestic_cup"
            ? round.name
            : dict[
                `${cupId === "fa_cup" ? "cupFaRound" : "cupEflRound"}${round.round}`
              ] ?? round.name,
        matches: getStoredCupDraw(
          cupId,
          round.round,
          getSeasonStartYear(currentDate)
        ).map((match, matchIndex) => ({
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
      }));
  }, [
    cupId,
    cupRules,
    cupVersion,
    currentDate,
    seasonYear,
    domesticCupTwoLegged,
    domesticCupSimulationRounds,
    showDomesticCupSimulation,
    t,
  ]);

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

  if (clubPage) {
    const isUserClub =
      Boolean(userClubName) &&
      normalizeFixtureClubName(clubPage.club.club_name) ===
        normalizeFixtureClubName(userClubName ?? "");
    return (
      <StandingsClubPage
        club={clubPage.club}
        view={clubPage.view}
        onViewChange={(view) =>
          setClubPage((current) =>
            current ? { ...current, view } : current
          )
        }
        onBack={() => setClubPage(null)}
        currentDate={currentDate}
        saveId={saveId}
        careerStartDate={careerStartDate}
        isUserClub={isUserClub}
        userClubName={userClubName ?? dict.yourClub ?? "Your club"}
        clubStanding={clubPage.row}
        userStanding={userStanding}
        fixtures={clubFixtures}
        headToHead={headToHeadFixtures}
      />
    );
  }

  if (showSeasonChampions) {
    const competitionSlug = (value: string) =>
      value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const activeChampionCompetition =
      subTab === "ucl" || subTab === "uel" || subTab === "uecl"
        ? {
            id: `continental:${subTab}`,
            name:
              subTab === "ucl"
                ? "UEFA Champions League"
                : subTab === "uel"
                  ? "UEFA Europa League"
                  : "UEFA Conference League",
          }
        : subTab.startsWith("cup:")
          ? {
              id: `domestic-cup:${competitionSlug(selectedCountry)}:${competitionSlug(subTab.slice(4))}`,
              name: subTab.slice(4),
            }
          : {
              id: `league:${competitionSlug(selectedCountry)}:${competitionSlug(selectedLeague)}`,
              name: selectedLeague,
            };
    return (
      <SeasonChampionsView
        saveId={saveId}
        firstSeasonYear={getSeasonStartYear(careerStartDate)}
        competitionId={activeChampionCompetition.id}
        competitionName={activeChampionCompetition.name}
        onBack={() => setShowSeasonChampions(false)}
      />
    );
  }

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
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSeasonChampions(true)}
              className="cursor-pointer rounded-menu border border-accent/40 bg-accent/10 px-3 py-1.5 text-xs font-bold text-accent-bright transition hover:bg-accent/20 focus-visible:outline-2 focus-visible:outline-accent-bright"
            >
              {dict.seasonChampionsButton ?? "Season Champions"}
            </button>
            <h2 className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              {t.standings}
            </h2>
          </div>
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
            rows={displayedLeagueRows}
            userClubName={userClubName}
            promotedClubs={promotedClubs}
            relegatedClubs={relegatedClubs}
            pinnedClubNames={pinnedClubNames}
            onSelectClub={(row) =>
              setClubPage({
                club: getClubInfo(row.club),
                row,
                view: "profile",
              })
            }
            onClubContextMenu={(event, row) => {
              event.preventDefault();
              setClubMenu({
                x: event.clientX,
                y: event.clientY,
                club: getClubInfo(row.club),
                row,
              });
            }}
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
            europeanTeamRosterLoading ||
            continentalCalculationLoading) && (
            <p className="py-6 text-center text-sm text-ink-muted" role="status">
              {dict.loadingLeagueTeams ?? "Loading competition teams…"}
            </p>
          )}
        {["ucl", "uel", "uecl"].includes(subTab) &&
          !teamsLoading &&
          !europeanTeamRosterLoading &&
          (teamsError ||
            europeanTeamRosterError ||
            continentalCalculationError) && (
            <p className="py-6 text-center text-sm text-red-300" role="alert">
              {teamsError ??
                europeanTeamRosterError ??
                continentalCalculationError}
            </p>
          )}
        {subTab === "ucl" &&
          !teamsLoading &&
          !europeanTeamRosterLoading &&
          !continentalCalculationLoading &&
          !teamsError &&
          !europeanTeamRosterError &&
          !continentalCalculationError && (
            <ContinentalStandingsPage
              key={`${subTab}-${getSeasonStartYear(currentDate)}`}
              competition="ucl"
              rows={uclRows}
              europeanQualificationEntries={europeanQualificationEntries}
              teamRoster={europeanTeamRoster}
              showQualificationGrid={isSecondSeason}
              userClubName={userClubName}
              currentDate={currentDate}
            />
          )}
        {subTab === "uel" &&
          !teamsLoading &&
          !europeanTeamRosterLoading &&
          !continentalCalculationLoading &&
          !teamsError &&
          !europeanTeamRosterError &&
          !continentalCalculationError && (
            <ContinentalStandingsPage
              key={`${subTab}-${getSeasonStartYear(currentDate)}`}
              competition="uel"
              rows={uelRows}
              europeanQualificationEntries={europeanQualificationEntries}
              teamRoster={europeanTeamRoster}
              showQualificationGrid={isSecondSeason}
              userClubName={userClubName}
              currentDate={currentDate}
            />
          )}
        {subTab === "uecl" &&
          !teamsLoading &&
          !europeanTeamRosterLoading &&
          !continentalCalculationLoading &&
          !teamsError &&
          !europeanTeamRosterError &&
          !continentalCalculationError && (
            <ContinentalStandingsPage
              key={`${subTab}-${getSeasonStartYear(currentDate)}`}
              competition="uecl"
              rows={ueclRows}
              europeanQualificationEntries={europeanQualificationEntries}
              teamRoster={europeanTeamRoster}
              showQualificationGrid={isSecondSeason}
              userClubName={userClubName}
              currentDate={currentDate}
            />
          )}
        {subTab.startsWith("cup:") && (
          <>
            {showDomesticCupSimulation && (
              <p className="mb-2 text-xs text-ink-muted">
                {getActiveLang() === "id"
                  ? `Skor ${activeCupName} disimulasikan dari rating klub; hasil tidak mengubah save.`
                  : `${activeCupName} scores are simulated from club ratings; the save is unchanged.`}
              </p>
            )}
            <CupBracketView
              rounds={cupRounds}
              userClubName={userClubName}
              emptyMessage={dict.cupDrawNotMade ?? "Draw not made yet."}
            />
          </>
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
      {clubMenu && (
        <LeagueClubActionsMenu
          x={clubMenu.x}
          y={clubMenu.y}
          title={clubMenu.club.club_name}
          subtitle={[
            `${dict.clubPositionShort ?? "Pos"} ${clubMenu.row.pos}`,
            zoneLabel(clubMenu.row.zone, dict),
          ]
            .filter(Boolean)
            .join(" · ")}
          groups={clubMenuGroups}
          onClose={() => setClubMenu(null)}
        />
      )}
      {clubActionFeedback && (
        <p
          role="status"
          className="fixed bottom-5 right-5 z-[80] rounded-menu border border-hairline bg-elevated px-3 py-2 text-xs font-semibold text-ink"
        >
          {clubActionFeedback}
        </p>
      )}
    </div>
  );
}
