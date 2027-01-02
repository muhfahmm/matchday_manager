import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTranslation } from "../../i18n/useTranslation";
import { LaptopResponsive } from "../../components/LaptopResponsive";
import type { TeamOption } from "../2team-picker/TeamPickerScreen";
import { HomeTab, type PlayerRow } from "./home/HomeTab";
import { SquadTab } from "./squad/SquadTab";
import {
  advanceInjuriesByDays,
  archiveInjuriesForSeason,
  rollTrainingInjuriesForAllTeams,
  usePlayerInjuries,
  type InjuryParticipant,
  type InjuryTeamInput,
} from "./squad/logic/injuries_logic";
import {
  getStaminaRiskBand,
  getPlayerStaminaState,
  recoverStaminaByDays,
  usePlayerStamina,
} from "./squad/logic/stamina_logic";
import {
  getTrainingLoad,
  useTrainingIntensity,
} from "./squad/logic/training_logic";
import { TransfersTab } from "./transfers/TransfersTab";
import { ProfileTab } from "./profile/ProfileTab";
import { NotificationTab } from "./notification/NotificationTab";
import { ScoutingTab } from "./scouting/ScoutingTab";
import { AcademyTab } from "./academy/AcademyTab";
import { OfficeTab } from "./office/OfficeTab";
import {
  loadCareerSeasonRecords,
  createCareerSeasonRecord,
  saveCareerSeasonRecord,
} from "./office/my_career/careerRecords";
import {
  generateLeagueFixtures,
  archiveHeadToHeadFixtures,
  initializeCareerMatchData,
  areAllLeaguePlayoffsComplete,
  beginPlayedResultsBatch,
  getPlayedResultsCount,
  getUserResultsVersion,
  rebuildBackgroundLeagueStandingsThroughDate,
  getLeaguePlayoffFixtures,
  getSeasonEndDate,
  getSeasonStartYear,
  fixtureRequiresPenaltyShootout,
  simulateBackgroundLeagueMatchesForDate,
  simulateBackgroundLeaguePlayoffMatchesForDate,
  simulateLeaguePlayoffsThroughDate,
  simulateEuropeanPlayoffMatchesThroughDate,
  simulateEuropeanKnockoutMatchesThroughDate,
  syncEuropeanMatchesThroughDate,
  ensureLeaguePlayoffsCompleteThroughDate,
  rebuildLeagueStandingsFromResults,
  recordFixtureResult,
  getRecordedEuropeanCompetitionChampion,
  resetCareerMatchData,
  simulateOtherPlayoffMatchesForDate,
  simulateOtherMatchesForDate,
  normalizeFixtureClubName,
  PLAYOFF_FIXTURES_UPDATED_EVENT,
  getRecordedEuropeanFixtureResults,
  getOtherMatchesForDate,
  getRecordedFixtureResult,
  type FixtureItem,
  type BackgroundLeagueRoster,
} from "./office/fixtures/fixturesData";
import { getUnplayedScheduledFixtures } from "./office/fixtures/fixtureCompletion";
import {
  archiveAssociationCoefficientSeason,
  getEuropeanCoefficientStandings,
} from "./office/league_coefficients/associationCoefficients";
import {
  getDomesticCupNamesForLeague,
  hasSecondDivision,
  getLeagueStandings,
} from "./office/standings/shared/standingsData";
import { simulateDomesticCupBracket } from "./office/cup_draw/domesticCupBracketSimulation";
import {
  loadSeasonChampionRecords,
  saveSeasonChampionRecords,
  type SeasonChampionRecord,
} from "./office/fixtures/champions_history_page/seasonChampions";
import {
  simulateSkippedMatch,
  type MatchSimulationHealthContext,
} from "./office/fixtures/skipMatchSim";
import { measureSync } from "./office/fixtures/perfMetrics";
import { invalidateOfficeRequests } from "./office/officeRequestCache";
import { loadCareerDate, saveCareerDate } from "./careerDateStorage";
import {
  CAREER_STORAGE_ERROR_EVENT,
  beginCareerStorageBatch,
  careerStorage,
  flushCareerStorage,
  getCareerStorageWriteMetrics,
  initializeCareerStorage,
  updateCareerStorageRevision,
} from "./careerStorage.ts";
import { beginCareerEventBatch } from "./careerEventBatch.ts";
import { HubNav } from "./HubNav";
import { MatchMenuScreen } from "../match_menu/MatchMenuScreen";
import {
  createScoreBasedPlayerMatchRecord,
  createScoreBasedRecordedLeagueMatch,
  getPlayerMatchSeasonYear,
  getPlayedNonLeagueFixtures,
  mergePlayerMatchRecords,
  needsScoreEstimateRefresh,
  needsSubstituteAppearanceBackfill,
  parsePlayerMatchRecords,
  persistPlayerMatchRecords,
  PLAYER_STATS_UPDATED_EVENT,
  rebalanceScoreEstimateRecord,
  upsertPlayerMatchRecord,
} from "./office/player_stats/playerStatsLogic";
import {
  findFixtureIdsWithoutStats,
  serializePlayerMatchRecords,
} from "./office/player_stats/playerStatsCodec";
import { usePlayerMatchRecords } from "./office/player_stats/usePlayerMatchRecords";
import type { CustomManagerProfile } from "../3custom-manager/CustomManagerScreen";
import {
  getEuropeanCompetitionId,
  getEuropeanKnockoutDrawDate,
  getEuropeanPlayoffDrawDate,
  type EuropeanCompetitionId,
  type EuropeanKnockoutDrawRound,
} from "../../competitionLogic/europe/europeanScheduleLogic";
import {
  deduplicateEuropeanQualificationEntries,
  applyEuropeanTitleHolderPlaces,
  calculateEuropeanQualificationEntries,
  getEuropeanAssociationProfile,
  buildEuropeanQualificationEntriesFromRoster,
  simulateEuropeanQualificationEntries,
  normalizeEuropeanQualificationStages,
  deduplicateEuropeanLeaguePhaseRoster,
  validateEuropeanLeaguePhaseRoster,
  type EuropeanQualificationEntries,
} from "../../competitionLogic/europe/europeanSlotsLogic";
import {
  CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT,
  getStoredContinentalPlayoffDraw,
} from "./office/standings/continental/continentalPlayoffBracketLogic";
import {
  CONTINENTAL_KNOCKOUT_DRAW_UPDATED_EVENT,
  getStoredContinentalKnockoutDraw,
} from "./office/standings/continental/continentalKnockoutDrawLogic";
import {
  EUROPEAN_LEAGUE_PHASE_DRAW_UPDATED_EVENT,
  getEuropeanLeaguePhaseScheduleAsync,
  getStoredEuropeanLeaguePhaseSchedule,
  saveEuropeanLeaguePhaseSchedule,
} from "../../competitionLogic/europe/europeanLeaguePhaseLogic";
import { getEuropeanLeaguePhaseDrawEvent } from "./office/fixtures/europeanLeaguePhaseDrawSchedule";
import {
  CUP_DRAW_UPDATED_EVENT,
  getCupDrawCalendarEvents,
  getEuropeanQualificationDrawCalendarEvents,
  getCupRoundParticipants,
  getStoredCupDraw,
  isCupDrawCompleted,
  saveCupDraw,
  settleCupMatchesBeforeDate,
  simulateCupDrawsThroughDateInBatches,
  type CupDrawMatch,
  type CupDrawCalendarEvent,
  type CupDrawTeamRosterEntry,
  type CupScheduleSelection,
} from "./office/cup_draw/cupDrawLogic";
import type { DebugSkipProgress } from "./debug/skipProgress";
import {
  getEuropeanQualificationCupId,
  getEuropeanQualificationDrawMatches,
  matchesEuropeanQualificationDraw,
} from "./office/fixtures/europeanQualificationSchedule";
import {
  FA_CUP_RULES,
  EFL_CUP_RULES,
  getDomesticCupRules,
  type CupCompetitionId,
} from "../../competitionLogic/england/rulesLogic";
import { ContinentalPlayoffDrawPage } from "./office/standings/continental/ContinentalPlayoffDrawPage";
import { EuropeanLeaguePhaseDrawPage } from "./office/standings/continental/EuropeanLeaguePhaseDrawPage";
import {
  calculateSeasonMovements,
  type ClubMovementMetadata,
  type FinalLeagueStanding,
  type PlayoffTie,
} from "../../competitionLogic/england/promotionRelegationLogic";
import {
  PROMOTION_RELEGATION_RULES,
  type EnglandLeagueId,
} from "../../competitionLogic/england/promotionRelegationRules";
import {
  applyTransferRoster,
  expireTransferNegotiations,
  useTransferCareerStore,
} from "./transfers/transferStore";

const FacilityScreen = lazy(
  () => import("./facility/FacilityScreen"),
);

interface CareerHubScreenProps {
  team: TeamOption;
  startDate: string;
  saveId: string;
  manager?: CustomManagerProfile;
  onOpenPreferences?: () => void;
  onExitToMenu: () => void;
}

type HubTab =
  | "home"
  | "notification"
  | "squad"
  | "scouting"
  | "academy"
  | "transfers"
  | "office"
  | "facility"
  | "profile";

interface DebugSkipRunMetrics {
  startedAt: number;
  initialPlayedResultCount: number;
  initialStorageMetrics: ReturnType<typeof getCareerStorageWriteMetrics>;
  simulatedCupMatches: number;
  persistedEntries: number;
}

interface WorldPlayerRow extends PlayerRow {
  club_id: string;
}

function logDebugSkipMetrics(
  metrics: DebugSkipRunMetrics,
  outcome: "completed" | "cancelled" | "failed" | "incomplete"
): void {
  const finalStorageMetrics = getCareerStorageWriteMetrics();
  console.info("[DEBUG SKIP] End-season run", {
    outcome,
    durationMs: Math.round(performance.now() - metrics.startedAt),
    simulatedCupMatches: metrics.simulatedCupMatches,
    recordedFixtureResults:
      getPlayedResultsCount() - metrics.initialPlayedResultCount,
    careerStorageEntriesWritten: metrics.persistedEntries,
    fileWriteIpcCalls:
      finalStorageMetrics.fileWriteIpcCalls -
      metrics.initialStorageMetrics.fileWriteIpcCalls,
    indexedDbWrites:
      finalStorageMetrics.indexedDbWrites -
      metrics.initialStorageMetrics.indexedDbWrites,
    fileFlushIpcCalls:
      finalStorageMetrics.fileFlushIpcCalls -
      metrics.initialStorageMetrics.fileFlushIpcCalls,
    mysqlQueries: 0,
  });
}

const CAREER_HUB_POLISH = [
  "[&_section_h2]:flex [&_section_h2]:items-center [&_section_h2]:gap-2 [&_section_h2]:tracking-[-0.01em]",
  "[&_section_h4]:flex [&_section_h4]:items-center [&_section_h4]:gap-2 [&_section_h4]:tracking-[-0.01em]",
  "[&_section_h2::before]:content-[''] [&_section_h2::before]:h-[0.95em] [&_section_h2::before]:w-[3px] [&_section_h2::before]:shrink-0 [&_section_h2::before]:bg-accent [&_section_h2::before]:[transform:skewX(-14deg)]",
  "[&_section_h4::before]:content-[''] [&_section_h4::before]:h-[0.95em] [&_section_h4::before]:w-[3px] [&_section_h4::before]:shrink-0 [&_section_h4::before]:bg-accent [&_section_h4::before]:[transform:skewX(-14deg)]",
  "[&_section_div.rounded-menu.bg-elevated:hover]:border-[color-mix(in_oklab,var(--color-accent)_45%,transparent)]",
  "[&_button:not(:disabled):active]:translate-y-px",
  "[&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-offset-2 [&_button:focus-visible]:outline-accent-bright",
  "[&_input:focus-visible]:outline-2 [&_input:focus-visible]:outline-offset-2 [&_input:focus-visible]:outline-accent-bright",
  "[&_[tabindex]:focus-visible]:outline-2 [&_[tabindex]:focus-visible]:outline-offset-2 [&_[tabindex]:focus-visible]:outline-accent-bright",
  "[&_.fixed.inset-0]:backdrop-blur-[6px] [&_.fixed.inset-0]:animate-hub-fade",
  "[&_.fixed.inset-0>:is(.rounded-panel,.rounded-menu)]:animate-hub-rise [&_.fixed.inset-0>:is(.rounded-panel,.rounded-menu)]:border-t-[3px] [&_.fixed.inset-0>:is(.rounded-panel,.rounded-menu)]:border-accent [&_.fixed.inset-0>:is(.rounded-panel,.rounded-menu)]:shadow-[0_30px_70px_-20px_rgb(0_0_0_/_0.85)] [&_.fixed.inset-0>:is(.rounded-panel,.rounded-menu)]:max-h-[90vh] [&_.fixed.inset-0>:is(.rounded-panel,.rounded-menu)]:overflow-y-auto",
  "[&_.fixed.bottom-5.right-5]:animate-[hub-rise_.2s_ease-out] [&_.fixed.bottom-5.right-5]:transition-[opacity,transform] [&_.fixed.bottom-5.right-5]:duration-200",
  "[&_.tabular]:[font-variant-numeric:tabular-nums]",
  "[&_.overflow-y-auto]:[scrollbar-width:thin] [&_.overflow-y-auto]:[scrollbar-color:var(--color-hairline)_transparent]",
  "[&_.overflow-x-auto]:[scrollbar-width:thin] [&_.overflow-x-auto]:[scrollbar-color:var(--color-hairline)_transparent]",
  "motion-reduce:[&_*]:animate-none motion-reduce:[&_*]:transition-none motion-reduce:[&_*::before]:animate-none motion-reduce:[&_*::before]:transition-none",
].join(" ");

function formatDate(iso: string, withYear = true): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    ...(withYear ? { weekday: "short", year: "numeric" } : {}),
  });
}

function yieldToBrowser(): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, 0));
}

function findCareerClub(teams: TeamOption[], clubId: string) {
  const normalizedClubId = String(clubId).trim().toLowerCase();
  return (
    teams.find(
      (candidate) =>
        String(candidate.id).trim().toLowerCase() === normalizedClubId
    ) ??
    teams.find(
      (candidate) =>
        candidate.is_selected_club === true ||
        candidate.is_selected_club === 1
    )
  );
}

interface EuropeanQualificationSnapshot {
  formatVersion?: number;
  ucl: string[];
  uel: string[];
  uecl: string[];
  entries?: EuropeanQualificationEntries;
}

const EUROPEAN_LEAGUE_PHASE_TEAM_COUNT = 36;
const EUROPEAN_QUALIFICATION_FORMAT_VERSION = 3;

function getEuropeanQualificationStorageKey(
  saveId: string,
  seasonYear: number
): string {
  return `matchday_european_qualification:${saveId}:${seasonYear}`;
}

function normalizeCurrentEuropeanRoster(
  roster: CupDrawTeamRosterEntry[]
): CupDrawTeamRosterEntry[] {
  const normalizedRoster = deduplicateEuropeanLeaguePhaseRoster(roster);
  const capacity = validateEuropeanLeaguePhaseRoster(
    normalizedRoster,
    EUROPEAN_LEAGUE_PHASE_TEAM_COUNT
  );
  if (!capacity.valid) {
    throw new Error(
      `Seeded European roster is invalid (UCL ${capacity.counts.ucl}, UEL ${capacity.counts.uel}, UECL ${capacity.counts.uecl}); expected 36 teams per competition.`
    );
  }
  return normalizedRoster;
}

async function applySavedEuropeanQualifications(
  roster: CupDrawTeamRosterEntry[],
  saveId: string,
  seasonYear: number
): Promise<{
  roster: CupDrawTeamRosterEntry[];
  entries: EuropeanQualificationEntries | null;
}> {
  try {
    const storageKey = getEuropeanQualificationStorageKey(saveId, seasonYear);
    const raw = careerStorage.getItem(storageKey);
    if (!raw) {
      const normalizedRoster = normalizeCurrentEuropeanRoster(roster);
      const entries =
        buildEuropeanQualificationEntriesFromRoster(normalizedRoster);
      await saveEuropeanQualifications(saveId, seasonYear, {
        ucl: normalizedRoster
          .filter((club) => club.ucl)
          .map((club) => club.club_name),
        uel: normalizedRoster
          .filter((club) => club.uel)
          .map((club) => club.club_name),
        uecl: normalizedRoster
          .filter((club) => club.uecl)
          .map((club) => club.club_name),
        entries,
      });
      return {
        roster: normalizedRoster,
        entries,
      };
    }

    const qualification = JSON.parse(raw) as EuropeanQualificationSnapshot;
    const validClubList = (clubs: unknown) =>
      Array.isArray(clubs) &&
      clubs.every((club) => typeof club === "string");
    const validEntries = (entries: unknown): entries is EuropeanQualificationEntries =>
      Boolean(
        entries &&
          typeof entries === "object" &&
          (["ucl", "uel", "uecl"] as const).every((competition) => {
            const rows = (entries as EuropeanQualificationEntries)[competition];
            return (
              Array.isArray(rows) &&
              rows.every(
                (entry) =>
                  Boolean(entry) &&
                  typeof entry.country === "string" &&
                  typeof entry.club === "string" &&
                  Number.isInteger(entry.position) &&
                  ["league_phase", "playoff", "qualifying"].includes(
                    entry.stage
                  ) &&
                  (entry.qualificationStatus === undefined ||
                    ["direct", "qualified", "eliminated"].includes(
                      entry.qualificationStatus
                    )) &&
                  (entry.qualificationResults === undefined ||
                    (Array.isArray(entry.qualificationResults) &&
                      entry.qualificationResults.every(
                        (result) =>
                          Number.isInteger(result.round) &&
                          typeof result.opponent === "string" &&
                          typeof result.score === "string" &&
                          (result.result === "W" || result.result === "L") &&
                          (result.isHome === undefined ||
                            typeof result.isHome === "boolean")
                      )))
              )
            );
          })
      );
    if (
      !validClubList(qualification.ucl) ||
      !validClubList(qualification.uel) ||
      !validClubList(qualification.uecl) ||
      (qualification.entries !== undefined &&
        !validEntries(qualification.entries))
    ) {
      throw new Error("Saved European qualification data is invalid.");
    }

    if (qualification.formatVersion !== EUROPEAN_QUALIFICATION_FORMAT_VERSION) {
      const sourceEntries = qualification.entries
        ? normalizeEuropeanQualificationStages(qualification.entries)
        : buildEuropeanQualificationEntriesFromRoster(roster);
      const simulation = simulateEuropeanQualificationEntries(
        sourceEntries,
        seasonYear,
        EUROPEAN_LEAGUE_PHASE_TEAM_COUNT
      );
      const qualifiedPlaces = {
        ucl: simulation.entries.ucl
          .filter(
            (entry) =>
              entry.qualificationStatus === "direct" ||
              entry.qualificationStatus === "qualified"
          )
          .map((entry) => entry.club),
        uel: simulation.entries.uel
          .filter(
            (entry) =>
              entry.qualificationStatus === "direct" ||
              entry.qualificationStatus === "qualified"
          )
          .map((entry) => entry.club),
        uecl: simulation.entries.uecl
          .filter(
            (entry) =>
              entry.qualificationStatus === "direct" ||
              entry.qualificationStatus === "qualified"
          )
          .map((entry) => entry.club),
      };
      const qualifiedClubs = {
        ucl: new Set(qualifiedPlaces.ucl.map(normalizeFixtureClubName)),
        uel: new Set(qualifiedPlaces.uel.map(normalizeFixtureClubName)),
        uecl: new Set(qualifiedPlaces.uecl.map(normalizeFixtureClubName)),
      };
      const normalizedRoster = normalizeCurrentEuropeanRoster(
        roster.map((club) => ({
          ...club,
          ucl: qualifiedClubs.ucl.has(
            normalizeFixtureClubName(club.club_name)
          ),
          uel: qualifiedClubs.uel.has(
            normalizeFixtureClubName(club.club_name)
          ),
          uecl: qualifiedClubs.uecl.has(
            normalizeFixtureClubName(club.club_name)
          ),
        }))
      );
      await saveEuropeanQualifications(saveId, seasonYear, {
        ...qualifiedPlaces,
        entries: simulation.entries,
      });
      return { roster: normalizedRoster, entries: simulation.entries };
    }

    const qualifiedClubs = {
      ucl: new Set(qualification.ucl.map(normalizeFixtureClubName)),
      uel: new Set(qualification.uel.map(normalizeFixtureClubName)),
      uecl: new Set(qualification.uecl.map(normalizeFixtureClubName)),
    };
    const entries = qualification.entries
      ? normalizeEuropeanQualificationStages(qualification.entries)
      : null;
    const qualifiedRoster = roster.map((club) => ({
      ...club,
      ucl: qualifiedClubs.ucl.has(
        normalizeFixtureClubName(club.club_name)
      ),
      uel: qualifiedClubs.uel.has(
        normalizeFixtureClubName(club.club_name)
      ),
      uecl: qualifiedClubs.uecl.has(
        normalizeFixtureClubName(club.club_name)
      ),
    }));
    const normalizedRoster = normalizeCurrentEuropeanRoster(qualifiedRoster);
    const savedEntries =
      entries &&
      (entries.ucl.length > 0 ||
        entries.uel.length > 0 ||
        entries.uecl.length > 0)
        ? entries
        : buildEuropeanQualificationEntriesFromRoster(normalizedRoster);
    const normalizedQualification: EuropeanQualificationSnapshot = {
      ...qualification,
      ucl: normalizedRoster
        .filter((club) => club.ucl)
        .map((club) => club.club_name),
      uel: normalizedRoster
        .filter((club) => club.uel)
        .map((club) => club.club_name),
      uecl: normalizedRoster
        .filter((club) => club.uecl)
        .map((club) => club.club_name),
      entries: savedEntries,
    };
    if (
      JSON.stringify(normalizedQualification) !== JSON.stringify(qualification)
    ) {
      await saveEuropeanQualifications(saveId, seasonYear, normalizedQualification);
    }
    return {
      roster: normalizedRoster,
      entries: savedEntries,
    };
  } catch (error) {
    console.error("Could not load saved European qualifications.", error);
    throw error;
  }
}

function buildNextEuropeanRoster(
  roster: CupDrawTeamRosterEntry[],
  qualifiedPlaces: EuropeanQualificationSnapshot,
  replaceAllPlaces = false
): CupDrawTeamRosterEntry[] {
  const qualifiedClubs = {
    ucl: new Set(qualifiedPlaces.ucl.map(normalizeFixtureClubName)),
    uel: new Set(qualifiedPlaces.uel.map(normalizeFixtureClubName)),
    uecl: new Set(qualifiedPlaces.uecl.map(normalizeFixtureClubName)),
  };
  const nextRoster = roster.map((club) =>
    replaceAllPlaces || club.country === "England"
      ? {
          ...club,
          ucl: qualifiedClubs.ucl.has(
            normalizeFixtureClubName(club.club_name)
          ),
          uel: qualifiedClubs.uel.has(
            normalizeFixtureClubName(club.club_name)
          ),
          uecl: qualifiedClubs.uecl.has(
            normalizeFixtureClubName(club.club_name)
          ),
        }
      : { ...club }
  );

  const deduplicatedRoster = deduplicateEuropeanLeaguePhaseRoster(nextRoster);

  for (const competition of ["ucl", "uel", "uecl"] as const) {
    const usedClubNames = new Set(
      deduplicatedRoster
        .filter((club) => club[competition])
        .map((club) => normalizeFixtureClubName(club.club_name))
    );
    if (replaceAllPlaces) {
      if (usedClubNames.size !== EUROPEAN_LEAGUE_PHASE_TEAM_COUNT) {
        throw new Error(
          `${competition.toUpperCase()} qualification produced ${usedClubNames.size} League Phase teams; expected ${EUROPEAN_LEAGUE_PHASE_TEAM_COUNT}.`
        );
      }
      continue;
    }
    const candidates = deduplicatedRoster
      .filter(
        (club) =>
          club.country !== "England" &&
          club.tier === 1 &&
          getEuropeanAssociationProfile(club.country) !== undefined &&
          !club.ucl &&
          !club.uel &&
          !club.uecl
      )
      .sort(
        (first, second) =>
          (getEuropeanAssociationProfile(first.country)?.coefficientRank ??
            Number.MAX_SAFE_INTEGER) -
            (getEuropeanAssociationProfile(second.country)?.coefficientRank ??
              Number.MAX_SAFE_INTEGER) ||
          second.ovr - first.ovr ||
          first.country.localeCompare(second.country) ||
          first.club_name.localeCompare(second.club_name)
      );

    if (usedClubNames.size > EUROPEAN_LEAGUE_PHASE_TEAM_COUNT) {
      throw new Error(
        `${competition.toUpperCase()} has ${usedClubNames.size} assigned clubs before qualification; expected at most ${EUROPEAN_LEAGUE_PHASE_TEAM_COUNT}.`
      );
    }
    let remaining = EUROPEAN_LEAGUE_PHASE_TEAM_COUNT - usedClubNames.size;
    for (const candidate of candidates) {
      if (remaining <= 0) break;
      const clubName = normalizeFixtureClubName(candidate.club_name);
      if (usedClubNames.has(clubName)) continue;
      candidate[competition] = true;
      usedClubNames.add(clubName);
      remaining -= 1;
    }
    if (remaining > 0) {
      throw new Error(
        `Could not fill all ${EUROPEAN_LEAGUE_PHASE_TEAM_COUNT} ${competition.toUpperCase()} league-phase places.`
      );
    }
  }

  const capacity = validateEuropeanLeaguePhaseRoster(
    deduplicatedRoster,
    EUROPEAN_LEAGUE_PHASE_TEAM_COUNT
  );
  if (!capacity.valid) {
    throw new Error(
      `European league-phase roster is invalid (UCL ${capacity.counts.ucl}, UEL ${capacity.counts.uel}, UECL ${capacity.counts.uecl}; expected ${EUROPEAN_LEAGUE_PHASE_TEAM_COUNT} unique clubs per competition and one competition per club).`
    );
  }

  return deduplicatedRoster;
}

function buildEuropeanQualificationEntries(
  leagueTables: Array<{
    country: string;
    rows: Array<{ club: string; pos: number }>;
  }>,
  leagueCupWinner?: string
): EuropeanQualificationEntries {
  const entries: EuropeanQualificationEntries = {
    ucl: [],
    uel: [],
    uecl: [],
  };
  for (const table of leagueTables) {
    if (!getEuropeanAssociationProfile(table.country)) {
      throw new Error(
        `No European qualification rules are configured for ${table.country}.`
      );
    }
    const allocation = calculateEuropeanQualificationEntries(
      table.country,
      table.rows,
      1,
      table.country === "England" ? { leagueCupWinner } : {}
    );
    for (const competition of ["ucl", "uel", "uecl"] as const) {
      entries[competition].push(...allocation[competition]);
    }
  }

  return deduplicateEuropeanQualificationEntries(entries);
}

async function saveEuropeanQualifications(
  saveId: string,
  seasonYear: number,
  qualification: EuropeanQualificationSnapshot
): Promise<void> {
  try {
    careerStorage.setItem(
      getEuropeanQualificationStorageKey(saveId, seasonYear),
      JSON.stringify({
        ...qualification,
        formatVersion: EUROPEAN_QUALIFICATION_FORMAT_VERSION,
      })
    );
    await flushCareerStorage();
  } catch (error) {
    throw Object.assign(new Error("Could not save European qualifications."), {
      cause: error,
    });
  }
}

export function CareerHubScreen({
  team,
  startDate,
  saveId,
  manager,
  onOpenPreferences,
  onExitToMenu,
}: CareerHubScreenProps) {
  const t = useTranslation("career-hub");
  const [careerTeam, setCareerTeam] = useState(team);
  const [activeTab, setActiveTab] = useState<HubTab>("home");
  const [playerStatsBackfillRequest, setPlayerStatsBackfillRequest] =
    useState<AbortController | null>(null);
  const [careerStorageReady, setCareerStorageReady] = useState(false);
  const [currentDate, setCurrentDate] = useState(() =>
    loadCareerDate(
      careerStorage,
      saveId,
      startDate || "2026-07-01",
      getSeasonStartYear(startDate || "2026-07-01")
    )
  );
  const {
    worldState: injuryWorldState,
    error: injuryStateError,
    updateWorldState: updateInjuryWorldState,
  } = usePlayerInjuries(saveId, currentDate);
  const {
    worldState: staminaWorldState,
    error: staminaStateError,
    updateWorldState: updateStaminaWorldState,
  } = usePlayerStamina(saveId, currentDate);
  const { intensities: trainingIntensities } = useTrainingIntensity(saveId);
  const highFatiguePlayerCount = useMemo(
    () =>
      Object.values(staminaWorldState?.players ?? {}).filter((player) => {
        const band = getStaminaRiskBand(player.currentStamina);
        return band === "high_risk" || band === "critical";
      }).length,
    [staminaWorldState]
  );
  const { records: playerMatchRecords, loadError: playerMatchRecordsError } =
    usePlayerMatchRecords(saveId);
  const [databasePlayers, setDatabasePlayers] = useState<PlayerRow[]>([]);
  const [worldPlayerRows, setWorldPlayerRows] = useState<WorldPlayerRow[]>([]);
  const [worldPlayersLoaded, setWorldPlayersLoaded] = useState(false);
  const [worldPlayersError, setWorldPlayersError] = useState<string | null>(null);
  const [playersLoading, setPlayersLoading] = useState(true);
  const [playersError, setPlayersError] = useState<string | null>(null);
  const [playerStatsSaveError, setPlayerStatsSaveError] = useState<string | null>(null);
  const transferCareerStore = useTransferCareerStore(saveId);
  const qualificationLoadSeasonYear = useRef(getSeasonStartYear(currentDate));
  const [careerTeams, setCareerTeams] = useState<TeamOption[]>([]);
  const [allLeagueTeams, setAllLeagueTeams] = useState<TeamOption[]>([]);
  const playersByTeamForHealthSimulation = useMemo(() => {
    const playersByClubId = new Map<string, PlayerRow[]>();
    for (const player of worldPlayerRows) {
      if (!player.club_id || !player.id) continue;
      const roster = playersByClubId.get(player.club_id) ?? [];
      roster.push(player);
      playersByClubId.set(player.club_id, roster);
    }

    const playersByTeam = new Map<string, PlayerRow[]>();
    const addTeamKey = (key: string, roster: PlayerRow[]) => {
      playersByTeam.set(key, roster);
      playersByTeam.set(
        key.trim().toLocaleLowerCase().replace(/[^a-z0-9]/g, ""),
        roster
      );
    };
    for (const team of allLeagueTeams) {
      const roster = playersByClubId.get(team.id) ?? [];
      addTeamKey(team.id, roster);
      addTeamKey(team.club_name, roster);
    }
    return playersByTeam;
  }, [allLeagueTeams, worldPlayerRows]);
  const createMatchHealthContext = (
    injuryState: NonNullable<typeof injuryWorldState>,
    staminaState: NonNullable<typeof staminaWorldState>
  ): MatchSimulationHealthContext => ({
    playersByTeam: playersByTeamForHealthSimulation,
    injuryWorldState: injuryState,
    staminaWorldState: staminaState,
  });
  const [careerTeamsLoading, setCareerTeamsLoading] = useState(true);
  const [careerTeamsError, setCareerTeamsError] = useState<string | null>(null);
  const [leagueTeams, setLeagueTeams] = useState<string[]>([]);
  const [cupTeamRoster, setCupTeamRoster] = useState<
    CupDrawTeamRosterEntry[]
  >([]);
  const [europeanTeamRoster, setEuropeanTeamRoster] = useState<
    CupDrawTeamRosterEntry[]
  >([]);
  const [europeanQualificationEntries, setEuropeanQualificationEntries] =
    useState<EuropeanQualificationEntries | null>(null);
  const [europeanTeamRosterLoading, setEuropeanTeamRosterLoading] =
    useState(true);
  const [europeanTeamRosterError, setEuropeanTeamRosterError] = useState<
    string | null
  >(null);
  const [drawRevision, setDrawRevision] = useState(0);
  const [standingsRevision, setStandingsRevision] = useState(0);
  const [seasonTransitionError, setSeasonTransitionError] = useState<string | null>(null);
  const [debugSkipError, setDebugSkipError] = useState<string | null>(null);
  const [debugSkipInProgress, setDebugSkipInProgress] = useState(false);
  const [debugSkipProgress, setDebugSkipProgress] =
    useState<DebugSkipProgress | null>(null);
  const [debugSkipCatchUpRevision, setDebugSkipCatchUpRevision] = useState(0);
  const debugSkipPendingRef = useRef(false);
  const debugSkipControllerRef = useRef<AbortController | null>(null);
  const debugSkipRunMetricsRef = useRef<DebugSkipRunMetrics | null>(null);
  const debugSkipCompletedSeasonRef = useRef<string | null>(null);
  const [seasonTransitioning, setSeasonTransitioning] = useState(false);
  const seasonTransitionInProgress = useRef(false);
  const playerStatsBackfillRef = useRef<
    ((scope?: "career" | "full") => Promise<void>) | null
  >(null);
  const playerStatsBackfillRequestRef = useRef<AbortController | null>(null);
  const playerStatsBackfillRunRef = useRef<object | null>(null);
  const requestPlayerStatsBackfill = useCallback(() => {
    const request = new AbortController();
    playerStatsBackfillRequestRef.current?.abort();
    playerStatsBackfillRequestRef.current = request;
    setPlayerStatsBackfillRequest(request);
    return () => {
      request.abort();
      if (playerStatsBackfillRequestRef.current === request) {
        playerStatsBackfillRequestRef.current = null;
        setPlayerStatsBackfillRequest((current) =>
          current === request ? null : current
        );
      }
    };
  }, []);
  const [cupDrawTarget, setCupDrawTarget] = useState<{
    competitionId: CupCompetitionId;
    seasonYear: number;
    roundNumber: number;
    cupName?: string;
    precomputedMatches?: CupDrawMatch[];
    additionalQualificationDraws?: {
      competitionId: CupCompetitionId;
      matches: CupDrawMatch[];
    }[];
  } | null>(null);
  const [cupScheduleTarget, setCupScheduleTarget] =
    useState<CupScheduleSelection | null>(null);
  const [continentalPlayoffDrawTarget, setContinentalPlayoffDrawTarget] =
    useState<{
      competition: EuropeanCompetitionId;
      seasonYear: number;
    } | null>(null);
  const [continentalKnockoutDrawTarget, setContinentalKnockoutDrawTarget] =
    useState<{
      competition: EuropeanCompetitionId;
      seasonYear: number;
      round: Exclude<EuropeanKnockoutDrawRound, "final">;
    } | null>(null);
  const [europeanLeaguePhaseDrawTarget, setEuropeanLeaguePhaseDrawTarget] =
    useState<{ seasonYear: number; drawDate: string } | null>(null);
  const worldInjuryTeams = useMemo<InjuryTeamInput[]>(() => {
    const playersByTeam = new Map<
      string,
      InjuryParticipant[]
    >();
    for (const player of worldPlayerRows) {
      if (!player.club_id || !player.id) continue;
      const roster = playersByTeam.get(player.club_id) ?? [];
      roster.push({
        playerId: player.id,
        playerName: player.name,
        age: player.age,
      });
      playersByTeam.set(player.club_id, roster);
    }
    return [...playersByTeam].map(([teamId, players]) => ({
      teamId,
      players,
    }));
  }, [worldPlayerRows]);
  useEffect(() => {
    const handleStorageError = (event: Event) => {
      const error = (event as CustomEvent<{ error?: unknown }>).detail?.error;
      const message =
        error instanceof Error ? error.message : "Could not persist career data.";
      setPlayerStatsSaveError(message);
    };
    window.addEventListener(CAREER_STORAGE_ERROR_EVENT, handleStorageError);
    return () =>
      window.removeEventListener(CAREER_STORAGE_ERROR_EVENT, handleStorageError);
  }, []);

  useEffect(() => {
    let active = true;
    const getAllPlayers = window.matchdayApi?.getAllPlayers;
    setWorldPlayersLoaded(false);
    setWorldPlayersError(null);
    if (!getAllPlayers) {
      setWorldPlayersLoaded(true);
      setWorldPlayersError("The database bridge cannot load global player data.");
      return () => {
        active = false;
      };
    }
    getAllPlayers()
      .then((rows) => {
        if (!active) return;
        const validRows = (rows as WorldPlayerRow[]).filter(
          (player) =>
            player &&
            typeof player.id === "string" &&
            typeof player.club_id === "string"
        );
        setWorldPlayerRows(validRows);
        setWorldPlayersLoaded(true);
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message =
          error instanceof Error
            ? error.message
            : "Could not load players from the database.";
        setWorldPlayersError(message);
        setWorldPlayersLoaded(true);
        console.error("Could not load global player data for injury simulation.", error);
      });
    return () => {
      active = false;
    };
  }, [saveId]);
  useEffect(() => {
    if (!injuryWorldState || !staminaWorldState || !worldPlayersLoaded) return;
    let active = true;
    const advanceHealthToCurrentDate = async () => {
      let nextState = injuryWorldState;
      let nextStaminaState = staminaWorldState;
      while (nextState.asOfDate < currentDate) {
        const previousSeason = getSeasonStartYear(nextState.asOfDate);
        nextState = advanceInjuriesByDays(1, nextState).worldState;
        const nextSeason = getSeasonStartYear(nextState.asOfDate);
        if (nextSeason > previousSeason) {
          nextState = archiveInjuriesForSeason(nextState, previousSeason);
        }
        if (nextStaminaState.asOfDate < nextState.asOfDate) {
          const injuredPlayerIds = new Set(
            nextState.injuries
              .filter(
                (injury) =>
                  injury.isActive &&
                  injury.startsAt <= nextState.asOfDate &&
                  injury.endsAt >= nextState.asOfDate
              )
              .map((injury) => injury.playerId)
          );
          nextStaminaState = recoverStaminaByDays(
            1,
            nextStaminaState,
            injuredPlayerIds
          ).worldState;
        }
        const teamsWithStamina = worldInjuryTeams.map((team) => ({
          ...team,
          players: team.players?.map((player) => {
            const stamina = getPlayerStaminaState(
              player.playerId,
              nextStaminaState,
              nextState.asOfDate
            );
            const daysSinceLastMatch = stamina.lastMatchDate
              ? Math.max(
                  0,
                  Math.floor(
                    (Date.parse(`${nextState.asOfDate}T00:00:00.000Z`) -
                      Date.parse(`${stamina.lastMatchDate}T00:00:00.000Z`)) /
                      86_400_000
                  )
                )
              : 30;
            return {
              ...player,
              currentStamina: stamina.currentStamina,
              matchFitness: stamina.matchFitness,
              fatigueDebt: stamina.fatigueDebt,
              daysSinceLastMatch,
              trainingLoad: getTrainingLoad(
                player.playerId
                  ? trainingIntensities[player.playerId]
                  : undefined
              ),
            };
          }),
        }));
        nextState = rollTrainingInjuriesForAllTeams(
          teamsWithStamina,
          nextState,
          nextState.asOfDate,
          nextState.asOfDate
        ).worldState;
        if (nextState.asOfDate < currentDate) {
          await yieldToBrowser();
          if (!active) return;
        }
      }
      while (nextStaminaState.asOfDate < currentDate) {
        const nextDateValue = new Date(
          `${nextStaminaState.asOfDate}T00:00:00.000Z`
        );
        nextDateValue.setUTCDate(nextDateValue.getUTCDate() + 1);
        const nextDate = nextDateValue.toISOString().slice(0, 10);
        const injuredPlayerIds = new Set(
          nextState.injuries
            .filter(
              (injury) =>
                injury.isActive &&
                injury.startsAt <= nextDate &&
                injury.endsAt >= nextDate
            )
            .map((injury) => injury.playerId)
        );
        nextStaminaState = recoverStaminaByDays(
          1,
          nextStaminaState,
          injuredPlayerIds
        ).worldState;
        if (nextStaminaState.asOfDate < currentDate) {
          await yieldToBrowser();
          if (!active) return;
        }
      }
      if (!active) return;
      if (nextState !== injuryWorldState) {
        updateInjuryWorldState(() => nextState);
      }
      if (nextStaminaState !== staminaWorldState) {
        updateStaminaWorldState(() => nextStaminaState);
      }
    };
    void advanceHealthToCurrentDate().catch((error: unknown) => {
      if (active) {
        console.error("Could not advance player health to the current date.", error);
      }
    });
    return () => {
      active = false;
    };
  }, [
    currentDate,
    injuryWorldState,
    staminaWorldState,
    trainingIntensities,
    updateInjuryWorldState,
    updateStaminaWorldState,
    worldInjuryTeams,
    worldPlayersLoaded,
  ]);
  useEffect(() => {
    let active = true;
    void initializeCareerStorage(saveId)
      .then(async () => {
        await initializeCareerMatchData(saveId);
        if (!active) return;
        const loadedDate = loadCareerDate(
          careerStorage,
          saveId,
          startDate || "2026-07-01",
          getSeasonStartYear(startDate || "2026-07-01")
        );
        qualificationLoadSeasonYear.current = getSeasonStartYear(loadedDate);
        setCurrentDate(loadedDate);
        setCareerStorageReady(true);
      })
      .catch((error: unknown) => {
        if (!active) return;
        console.error("Could not initialize career storage.", error);
        setPlayerStatsSaveError(
          error instanceof Error ? error.message : "Could not initialize career storage."
        );
      });
    return () => {
      active = false;
    };
  }, [saveId, startDate]);

  useEffect(() => {
    try {
      if (!careerStorageReady) return;
      if (
        careerStorage.getItem(`matchday_career_date:${saveId}`) === currentDate
      ) {
        return;
      }
      saveCareerDate(careerStorage, saveId, currentDate);
    } catch (error) {
      console.error("Could not persist the current career date.", error);
    }
  }, [careerStorageReady, currentDate, saveId]);
  useEffect(() => {
    if (!careerStorageReady) return;
    try {
      const historicalHeadToHead = parsePlayerMatchRecords(
        careerStorage.getItem(`matchday_player_stats_v1:${saveId}`)
      )
        .filter((record) => record.teamId === careerTeam.id)
        .map((record) => ({
          id: `${record.date}:${record.fixtureId}`,
          date: record.date,
          competition: record.competitionName,
          home: record.isHome ? careerTeam.club_name : record.opponent,
          away: record.isHome ? record.opponent : careerTeam.club_name,
          score: `${record.homeScore}-${record.awayScore}`,
        }));
      void archiveHeadToHeadFixtures(
        saveId,
        careerTeam.club_name,
        [],
        historicalHeadToHead
      ).catch((error: unknown) => {
        console.error("Could not migrate historical head-to-head records.", error);
      });
    } catch (error) {
      console.error("Could not read historical player match stats.", error);
    }
  }, [careerStorageReady, careerTeam.club_name, careerTeam.id, saveId]);
  useEffect(() => {
    const refreshPlayoffs = () =>
      setStandingsRevision((revision) => revision + 1);
    window.addEventListener(PLAYOFF_FIXTURES_UPDATED_EVENT, refreshPlayoffs);
    return () => {
      window.removeEventListener(
        PLAYOFF_FIXTURES_UPDATED_EVENT,
        refreshPlayoffs
      );
    };
  }, []);
  useEffect(() => {
    let active = true;
    const api = window.matchdayApi;
    setCareerTeams([]);
    setCareerTeamsLoading(true);
    setCareerTeamsError(null);
    if (!api?.getCareerTeams) {
      const message =
        "Could not load career clubs: the database bridge is unavailable.";
      console.error(message);
      setCareerTeamsError(message);
      setCareerTeamsLoading(false);
      return () => {
        active = false;
      };
    }

    api
      .getCareerTeams(saveId)
      .then((rows) => {
        if (!active) return;
        setCareerTeams(rows);
        const selectedTeam = findCareerClub(rows, team.id);
        if (!selectedTeam) {
          throw new Error(
            `Club ${team.club_name} is missing from career ${saveId}'s database roster.`
          );
        }
        setCareerTeam(selectedTeam);
        setCupTeamRoster(
          rows
            .filter(
              (row) =>
                row.country === selectedTeam.country &&
                Boolean(row.league) &&
                Boolean(row.club_name)
            )
            .map(({ country, league, tier, club_name, ovr, based_city, region, target_tier7_pool, region_override }) => ({
              country,
              league,
              tier,
              club_name,
              ovr,
              based_city,
              region,
              targetTier7Pool: target_tier7_pool,
              regionOverride: region_override,
            }))
        );
        const clubs = rows
          .filter(
            (row) =>
              row.country === selectedTeam.country &&
              row.league === selectedTeam.league &&
              Boolean(row.club_name)
          )
          .map((row) => row.club_name);
        if (clubs.length < 2) {
          throw new Error(`No league teams found for ${selectedTeam.league}.`);
        }
        setLeagueTeams(clubs);
      })
      .catch((error: unknown) => {
        if (active) {
          console.error("Could not load career league clubs.", error);
          setCareerTeamsError(
            error instanceof Error
              ? error.message
              : "Could not load career league clubs."
          );
        }
      })
      .finally(() => {
        if (active) setCareerTeamsLoading(false);
      });

    if (api.getTeams) {
      setEuropeanTeamRosterLoading(true);
      setEuropeanTeamRosterError(null);
      api.getTeams()
        .then(async (rows) => {
          await initializeCareerStorage(saveId);
          if (!active) return;
          const validRows = rows.filter(
            (row) =>
              Boolean(row.country) &&
              Boolean(row.league) &&
              Boolean(row.club_name)
          );
          setAllLeagueTeams(validRows);
          setEuropeanTeamRosterError(null);
          const savedQualifications = await applySavedEuropeanQualifications(
            validRows.map((row) => ({
              country: row.country,
              league: row.league,
              club_name: row.club_name,
              ovr: row.ovr,
              tier: row.tier,
              based_city: row.based_city,
              ucl: row.ucl,
              uel: row.uel,
              uecl: row.uecl,
            })),
            saveId,
            qualificationLoadSeasonYear.current
          );
          setEuropeanTeamRoster(savedQualifications.roster);
          setEuropeanQualificationEntries(savedQualifications.entries);
        })
        .catch((error: unknown) => {
          if (!active) return;
          console.error("Could not load European qualification roster.", error);
          setEuropeanTeamRosterError(
            error instanceof Error
              ? error.message
              : "Could not load European competition teams."
          );
        })
        .finally(() => {
          if (active) setEuropeanTeamRosterLoading(false);
        });
    } else {
      setEuropeanTeamRosterError(
        "Could not load European competition teams: the database bridge is unavailable."
      );
      setEuropeanTeamRosterLoading(false);
    }

    return () => {
      active = false;
    };
  }, [saveId, startDate, team.id, team.club_name]);

  const currentLeagueTeams =
    leagueTeams.length > 0 ? leagueTeams : undefined;
  const userEuropeanEntry = europeanTeamRoster.find(
    (club) =>
      normalizeFixtureClubName(club.club_name) ===
      normalizeFixtureClubName(careerTeam.club_name)
  );
  const backgroundLeagueRosters = useMemo<BackgroundLeagueRoster[]>(() => {
    const divisions = new Map<
      string,
      { country: string; leagueName: string; tier: number; teams: Set<string> }
    >();
    const careerCountries = new Set(careerTeams.map((club) => club.country));
    const addClub = (
      club: Pick<TeamOption, "country" | "league" | "club_name"> & {
        tier?: number;
      }
    ) => {
      if (!club.country || !club.league || !club.club_name) return;
      const key = JSON.stringify([club.country, club.league]);
      let division = divisions.get(key);
      if (!division) {
        division = {
          country: club.country,
          leagueName: club.league,
          tier: club.tier ?? 1,
          teams: new Set<string>(),
        };
        divisions.set(key, division);
      }
      division.tier = Math.min(division.tier, club.tier ?? 1);
      division.teams.add(club.club_name);
    };
    for (const club of europeanTeamRoster) {
      if (!careerCountries.has(club.country)) addClub(club);
    }
    for (const club of careerTeams) addClub(club);
    return Array.from(divisions.values(), ({ country, leagueName, tier, teams }) => ({
      country,
      leagueName,
      tier,
      teams: Array.from(teams),
    }));
  }, [careerTeams, europeanTeamRoster]);
  const seasonYear = getSeasonStartYear(currentDate);
  const userResultsVersion = getUserResultsVersion();
  const playoffStandingsRevision =
    currentDate >= `${seasonYear + 1}-06-01` ? standingsRevision : 0;
  const isSecondSeason =
    seasonYear > getSeasonStartYear(startDate);
  const seasonFixtures = useMemo(
    () => {
      if (!careerStorageReady) return [];
      return measureSync("generateSeasonFixtures", () =>
        generateLeagueFixtures(
          careerTeam.club_name,
          careerTeam.league,
          careerTeam.cup_competitions,
          careerTeam.stadium_name,
          currentLeagueTeams,
          seasonYear,
          {
            ucl: userEuropeanEntry?.ucl,
            uel: userEuropeanEntry?.uel,
            uecl: userEuropeanEntry?.uecl,
          },
          europeanTeamRoster,
          europeanQualificationEntries
        )
      );
    },
    [
      careerStorageReady,
      careerTeam.club_name,
      careerTeam.league,
      careerTeam.cup_competitions,
      careerTeam.stadium_name,
      currentLeagueTeams,
      seasonYear,
      userEuropeanEntry?.ucl,
      userEuropeanEntry?.uel,
      userEuropeanEntry?.uecl,
      europeanTeamRoster,
      europeanQualificationEntries,
      drawRevision,
      playoffStandingsRevision,
    ]
  );
  const seasonFixturesRef = useRef(seasonFixtures);
  useEffect(() => {
    seasonFixturesRef.current = seasonFixtures;
  }, [seasonFixtures]);

  useEffect(() => {
    if (leagueTeams.length < 2) return;
    let active = true;
    void rebuildBackgroundLeagueStandingsThroughDate(
        currentDate,
        seasonYear,
        backgroundLeagueRosters,
        careerTeam.league,
        careerTeam.country,
        () =>
          measureSync("rebuildLeagueStandings", () =>
            rebuildLeagueStandingsFromResults(
              seasonFixtures,
              careerTeam.club_name,
              currentDate,
              leagueTeams
            )
          ),
        () => active
      )
      .then(() => {
        if (active) setStandingsRevision((revision) => revision + 1);
      })
      .catch((error: unknown) => {
        console.error("Could not rebuild background league standings.", error);
      });
    return () => {
      active = false;
    };
  }, [
    backgroundLeagueRosters,
    leagueTeams,
    careerTeam.club_name,
    careerTeam.league,
    saveId,
    seasonYear,
  ]);

  useEffect(() => {
    if (leagueTeams.length < 2 || !currentLeagueTeams) return;
    if (playerMatchRecords === null && !playerMatchRecordsError) return;
    if (
      !injuryWorldState ||
      !staminaWorldState ||
      !worldPlayersLoaded ||
      injuryWorldState.asOfDate < currentDate ||
      staminaWorldState.asOfDate < currentDate
    ) {
      return;
    }
    let active = true;
    const isDebugSkipFinalizing = debugSkipPendingRef.current;
    const releaseEventBatch = beginCareerEventBatch();
    const releasePlayedResultsBatch = beginPlayedResultsBatch();
    const pendingPlayerMatchRecords: Parameters<
      typeof persistPlayerMatchRecords
    >[1] = [];
    const persistPendingPlayerMatchRecords = () => {
      if (pendingPlayerMatchRecords.length === 0) return;
      persistPlayerMatchRecords(saveId, pendingPlayerMatchRecords);
      pendingPlayerMatchRecords.length = 0;
    };
    void (async () => {
    let settledAny = false;
    let injuriesForSimulation = injuryWorldState;
    let staminaForSimulation = staminaWorldState;
    const healthContext = createMatchHealthContext(
      injuriesForSimulation,
      staminaForSimulation
    );
    let recordsForRotation = playerMatchRecords ?? [];
    const playersForFixture = (fixture: FixtureItem) =>
      transferCareerStore.error
        ? databasePlayers
        : applyTransferRoster(
            databasePlayers,
            careerTeam.id,
            fixture.date,
            transferCareerStore.store
          );
    const playersForClubName = (clubName: string) => {
      const club = allLeagueTeams.find(
        (candidate) =>
          normalizeFixtureClubName(candidate.club_name) ===
          normalizeFixtureClubName(clubName)
      );
      return club
        ? worldPlayerRows.filter((player) => player.club_id === club.id)
        : [];
    };
    const skippedMatchOptions = (
      fixture: FixtureItem,
      requiresWinner: boolean
    ) => ({
      saveSeed: `${saveId}-${seasonYear}`,
      myRating: careerTeam.ovr,
      oppRating: 75,
      requiresWinner,
      myTeamId: careerTeam.id,
      oppTeamId: fixture.opponent,
      myPlayers: playersForFixture(fixture),
      oppPlayers: playersForClubName(fixture.opponent),
      playerMatchRecords: recordsForRotation,
      injuryWorldState: injuriesForSimulation,
      staminaWorldState: staminaForSimulation,
      formation: manager?.formation ?? "4-3-3",
      skipPlayerMatchRecord: isDebugSkipFinalizing,
    });
    const persistQuickSimStats = (result: ReturnType<typeof simulateSkippedMatch>) => {
      const nextInjuryState = result.injuryWorldState;
      const nextStaminaState = result.staminaWorldState;
      if (nextInjuryState) {
        injuriesForSimulation = nextInjuryState;
        healthContext.injuryWorldState = nextInjuryState;
      }
      if (nextStaminaState) {
        staminaForSimulation = nextStaminaState;
        healthContext.staminaWorldState = nextStaminaState;
      }
      if (!result.playerMatchRecord) return;
      try {
        pendingPlayerMatchRecords.push(result.playerMatchRecord);
        recordsForRotation = mergePlayerMatchRecords(
          recordsForRotation,
          [result.playerMatchRecord]
        );
        setPlayerStatsSaveError(null);
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Could not save quick-sim player statistics.";
        setPlayerStatsSaveError(message);
        console.error("Could not save quick-sim player statistics.", error);
      }
    };
    const overdueFixtures = seasonFixtures.filter(
      (fixture) =>
        fixture.comp !== "playoff" &&
        (fixture.date < currentDate ||
          (currentDate >= endOfSeasonDate &&
            fixture.date === currentDate)) &&
        fixture.status !== "played" &&
        !getRecordedFixtureResult(fixture.id)
    );
    if (isDebugSkipFinalizing) {
      setDebugSkipProgress({
        phase: "Finalizing",
        completed: 0,
        total: overdueFixtures.length,
        simulatedMatches: 0,
      });
    }
    let processedFixtures = 0;
    for (const fixture of overdueFixtures) {
        if (!active) return;
        if (processedFixtures > 0 && processedFixtures % 4 === 0) {
          await yieldToBrowser();
          if (!active) return;
        }
        processedFixtures += 1;
      if (
        isDebugSkipFinalizing &&
        (processedFixtures % 4 === 0 || processedFixtures === overdueFixtures.length)
      ) {
        setDebugSkipProgress({
          phase: "Finalizing",
          completed: processedFixtures,
          total: overdueFixtures.length,
          simulatedMatches: 0,
        });
      }
      const result = simulateSkippedMatch(
        fixture,
        skippedMatchOptions(
          fixture,
          fixtureRequiresPenaltyShootout(fixture)
        )
      );
      persistQuickSimStats(result);
      recordFixtureResult(
        fixture.id,
        result.homeScore,
        result.awayScore,
        fixture.isHome,
        result.penalties,
        {
          comp: fixture.comp,
          homeClub: fixture.homeTeam,
          awayClub: fixture.awayTeam,
          date: fixture.date,
          competitionName: fixture.compName,
          headToHeadTrackedClub: careerTeam.club_name,
          cupId: fixture.cupId,
          cupSeasonYear: fixture.cupSeasonYear,
          cupLeg: fixture.cupLeg,
          continentalCompetition:
            fixture.comp === "continental" && !fixture.cupId
              ? getEuropeanCompetitionId(fixture.compName)
              : undefined,
          europeanPlayoffTieId: fixture.europeanPlayoffTieId,
          europeanKnockoutTieId: fixture.europeanKnockoutTieId,
          europeanKnockoutRound: fixture.europeanKnockoutRound,
          aiSubstitutions: fixture.isHome
            ? {
                home: result.substitutions.my,
                away: result.substitutions.opponent,
              }
            : {
                home: result.substitutions.opponent,
                away: result.substitutions.my,
              },
        }
      );
      if (fixture.comp === "league") {
        simulateOtherMatchesForDate(
          fixture.date,
          careerTeam.club_name,
          fixture.opponent,
          fixture.leagueTeams,
          healthContext,
          isDebugSkipFinalizing
        );
      }
      settledAny = true;
    }
    settledAny =
      simulateEuropeanPlayoffMatchesThroughDate(
        currentDate,
        careerTeam.club_name,
        europeanTeamRoster,
        false,
        healthContext
      ) > 0 || settledAny;
    settledAny =
      simulateEuropeanKnockoutMatchesThroughDate(
        currentDate,
        careerTeam.club_name,
        europeanTeamRoster,
        false,
        healthContext
      ) > 0 || settledAny;

    const includeCurrentDatePlayoffs =
      currentDate >= getSeasonEndDate(seasonYear);
    let processedPlayoffDates = 0;
    for (
      let date = `${seasonYear + 1}-06-04`;
      date < currentDate || (includeCurrentDatePlayoffs && date === currentDate);
    ) {
      if (!active) return;
      if (processedPlayoffDates > 0 && processedPlayoffDates % 2 === 0) {
        await yieldToBrowser();
        if (!active) return;
      }
      processedPlayoffDates += 1;
      const userPlayoffFixtures = getLeaguePlayoffFixtures(
        careerTeam.league,
        leagueTeams,
        seasonYear,
        careerTeam.club_name
      ).filter(
        (fixture) => fixture.date === date && fixture.status !== "played"
      );
      for (const fixture of userPlayoffFixtures) {
        const result = simulateSkippedMatch(
          fixture,
          skippedMatchOptions(fixture, true)
        );
        persistQuickSimStats(result);
        recordFixtureResult(
          fixture.id,
          result.homeScore,
          result.awayScore,
          fixture.isHome,
          result.penalties,
          {
            comp: "playoff",
            homeClub: fixture.homeTeam,
            awayClub: fixture.awayTeam,
            date: fixture.date,
            competitionName: fixture.compName,
            headToHeadTrackedClub: careerTeam.club_name,
            aiSubstitutions: fixture.isHome
              ? {
                  home: result.substitutions.my,
                  away: result.substitutions.opponent,
                }
              : {
                  home: result.substitutions.opponent,
                  away: result.substitutions.my,
                },
          }
        );
        settledAny = true;
      }
      simulateOtherPlayoffMatchesForDate(
        date,
        careerTeam.league,
        leagueTeams,
        careerTeam.club_name,
        healthContext
      );
      simulateBackgroundLeaguePlayoffMatchesForDate(
        date,
        seasonYear,
        backgroundLeagueRosters,
        careerTeam.league,
        careerTeam.country,
        healthContext
      );
      const [year, month, day] = date.split("-").map(Number);
      const next = new Date(year, month - 1, day + 1);
      date = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}-${String(next.getDate()).padStart(2, "0")}`;
    }

    for (let round = 0; round < 4; round += 1) {
      if (!active) return;
      settledAny =
        simulateLeaguePlayoffsThroughDate(
          currentDate,
          seasonYear,
          backgroundLeagueRosters,
          careerTeam.league,
          careerTeam.club_name,
          careerTeam.country,
          healthContext
        ) > 0 || settledAny;
      const overdueUserPlayoffs = getLeaguePlayoffFixtures(
        careerTeam.league,
        leagueTeams,
        seasonYear,
        careerTeam.club_name
      ).filter(
        (fixture) =>
          (fixture.date < currentDate ||
            (includeCurrentDatePlayoffs && fixture.date === currentDate)) &&
          fixture.status !== "played"
      );
      if (overdueUserPlayoffs.length === 0) break;
      for (const fixture of overdueUserPlayoffs) {
        const result = simulateSkippedMatch(
          fixture,
          skippedMatchOptions(fixture, true)
        );
        persistQuickSimStats(result);
        recordFixtureResult(
          fixture.id,
          result.homeScore,
          result.awayScore,
          fixture.isHome,
          result.penalties,
          {
            comp: "playoff",
            homeClub: fixture.homeTeam,
            awayClub: fixture.awayTeam,
            date: fixture.date,
            competitionName: fixture.compName,
            headToHeadTrackedClub: careerTeam.club_name,
            aiSubstitutions: fixture.isHome
              ? {
                  home: result.substitutions.my,
                  away: result.substitutions.opponent,
                }
              : {
                  home: result.substitutions.opponent,
                  away: result.substitutions.my,
                },
          }
        );
        settledAny = true;
      }
    }
    settledAny =
      ensureLeaguePlayoffsCompleteThroughDate(
        currentDate,
        seasonYear,
        backgroundLeagueRosters,
        careerTeam.league,
        careerTeam.club_name,
        careerTeam.country,
        healthContext
      ) > 0 || settledAny;

    if (!isDebugSkipFinalizing) {
      await syncEuropeanMatchesThroughDate(
        currentDate,
        careerTeam.club_name,
        europeanTeamRoster,
        seasonFixtures,
        false,
        false,
        healthContext,
        debugSkipControllerRef.current?.signal
      );
    }
    if (!active) return;
    updateInjuryWorldState(() => healthContext.injuryWorldState);
    updateStaminaWorldState(() => healthContext.staminaWorldState);
    if (settledAny) setStandingsRevision((revision) => revision + 1);
    if (
      debugSkipPendingRef.current &&
      currentDate >= getSeasonEndDate(seasonYear)
    ) {
      const unplayedFixtures = getUnplayedScheduledFixtures(
        seasonFixtures.filter((fixture) => fixture.comp !== "playoff"),
        currentDate,
        (fixtureId) => Boolean(getRecordedFixtureResult(fixtureId))
      );
      const unplayedPlayoffs = getLeaguePlayoffFixtures(
        careerTeam.league,
        leagueTeams,
        seasonYear,
        careerTeam.club_name
      ).filter(
        (fixture) =>
          fixture.date <= currentDate &&
          !getRecordedFixtureResult(fixture.id)
      );
      if (unplayedFixtures.length > 0 || unplayedPlayoffs.length > 0) {
        setDebugSkipError(
          `Season catch-up left ${unplayedFixtures.length + unplayedPlayoffs.length} scheduled match(es) unplayed.`
        );
      } else {
        setDebugSkipError(null);
      }
      releasePlayedResultsBatch();
      persistPendingPlayerMatchRecords();
      await flushCareerStorage();
      const skipMetrics = debugSkipRunMetricsRef.current;
      if (skipMetrics) {
        logDebugSkipMetrics(
          skipMetrics,
          unplayedFixtures.length > 0 || unplayedPlayoffs.length > 0
            ? "incomplete"
            : "completed"
        );
        debugSkipRunMetricsRef.current = null;
      }
      debugSkipPendingRef.current = false;
      debugSkipCompletedSeasonRef.current = `${saveId}:${seasonYear}`;
      setDebugSkipInProgress(false);
      setDebugSkipProgress(null);
      debugSkipControllerRef.current = null;
    }
    })().catch((error: unknown) => {
      console.error("Could not advance career fixtures.", error);
      if (debugSkipPendingRef.current) {
        setDebugSkipError(error instanceof Error ? error.message : String(error));
        debugSkipPendingRef.current = false;
        setDebugSkipInProgress(false);
        setDebugSkipProgress(null);
        debugSkipControllerRef.current = null;
        const skipMetrics = debugSkipRunMetricsRef.current;
        if (skipMetrics) {
          logDebugSkipMetrics(skipMetrics, "failed");
          debugSkipRunMetricsRef.current = null;
        }
      }
    }).finally(() => {
      releasePlayedResultsBatch();
      try {
        persistPendingPlayerMatchRecords();
      } catch (error) {
        console.error("Could not persist catch-up player statistics.", error);
        if (debugSkipPendingRef.current) {
          setDebugSkipError(
            error instanceof Error ? error.message : String(error)
          );
        }
      }
      releaseEventBatch();
    });
    return () => {
      active = false;
    };
  }, [
    careerTeam,
    currentDate,
    currentLeagueTeams,
    backgroundLeagueRosters,
    leagueTeams,
    saveId,
    seasonFixtures,
    seasonYear,
    europeanTeamRoster,
    playerMatchRecords,
    playerMatchRecordsError,
    databasePlayers,
    allLeagueTeams,
    worldPlayerRows,
    playersByTeamForHealthSimulation,
    injuryWorldState,
    updateInjuryWorldState,
    staminaWorldState,
    updateStaminaWorldState,
    transferCareerStore.error,
    transferCareerStore.store,
    careerTeam.id,
    careerTeam.ovr,
    manager?.formation,
    debugSkipCatchUpRevision,
  ]);

  const endOfSeasonDate = getSeasonEndDate(seasonYear);
  const isUclQualificationParticipant = useMemo(
    () =>
      !europeanQualificationEntries &&
      europeanTeamRoster.length > 0 &&
      getCupRoundParticipants(
        "ucl_qualifying",
        1,
        europeanTeamRoster,
        seasonYear
      ).includes(careerTeam.club_name),
    [
      careerTeam.club_name,
      europeanQualificationEntries,
      europeanTeamRoster,
      seasonYear,
    ]
  );
  const cupDrawEvents = useMemo(
    () =>
      [
        ...getCupDrawCalendarEvents(
          careerTeam.cup_competitions ?? "FA Cup, Carabao Cup",
          getSeasonStartYear(currentDate),
          cupTeamRoster.length,
          isSecondSeason && isUclQualificationParticipant,
          seasonFixtures
            .filter((fixture) => fixture.comp === "continental")
            .map((fixture) => fixture.date)
        ),
        ...getEuropeanQualificationDrawCalendarEvents(
          europeanQualificationEntries,
          careerTeam.club_name,
          getSeasonStartYear(currentDate),
          isSecondSeason
        ),
      ].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)),
      [
        careerTeam.cup_competitions,
        isSecondSeason,
        isUclQualificationParticipant,
        europeanQualificationEntries,
        currentDate,
        cupTeamRoster.length,
        seasonFixtures,
      ]
  );
  const europeanLeaguePhaseDrawEvent = useMemo(
    () => isSecondSeason
      ? getEuropeanLeaguePhaseDrawEvent(
          europeanQualificationEntries,
          europeanTeamRoster,
          seasonYear
        )
      : null,
    [
      drawRevision,
      europeanQualificationEntries,
      europeanTeamRoster,
      isSecondSeason,
      seasonYear,
    ]
  );
  const todayEuropeanLeaguePhaseDraw =
    europeanLeaguePhaseDrawEvent !== null &&
    europeanLeaguePhaseDrawEvent.date <= currentDate &&
    !europeanLeaguePhaseDrawEvent.completed
      ? europeanLeaguePhaseDrawEvent
      : null;
  useEffect(() => {
    if (isSecondSeason || europeanTeamRoster.length === 0) return;
    let active = true;
    const ensureFirstSeasonSchedules = async () => {
      for (const competition of ["ucl", "uel", "uecl"] as const) {
        if (
          getStoredEuropeanLeaguePhaseSchedule(
            competition,
            europeanTeamRoster,
            seasonYear
          )
        ) {
          continue;
        }
        try {
          const schedule = await getEuropeanLeaguePhaseScheduleAsync(
            competition,
            europeanTeamRoster,
            seasonYear
          );
          if (!active) return;
          if (
            !getStoredEuropeanLeaguePhaseSchedule(
              competition,
              europeanTeamRoster,
              seasonYear
            )
          ) {
            saveEuropeanLeaguePhaseSchedule(
              competition,
              europeanTeamRoster,
              seasonYear,
              schedule
            );
          }
        } catch (error) {
          console.error(
            `Could not create the first-season ${competition.toUpperCase()} League Phase schedule.`,
            error
          );
        }
      }
    };
    void ensureFirstSeasonSchedules();
    return () => {
      active = false;
    };
  }, [europeanTeamRoster, isSecondSeason, seasonYear]);
  useEffect(() => {
    if (!isSecondSeason || currentDate >= endOfSeasonDate) return;
    for (const competition of ["ucl", "uel", "uecl"] as const) {
      const expectedMatches = getEuropeanQualificationDrawMatches(
        europeanQualificationEntries,
        competition,
        seasonYear
      );
      const cupId = getEuropeanQualificationCupId(competition);
      const storedMatches = [1, 2, 3, 4].flatMap((roundNumber) =>
        getStoredCupDraw(cupId, roundNumber, seasonYear)
      );
      if (
        expectedMatches.length === 0 ||
        !matchesEuropeanQualificationDraw(storedMatches, expectedMatches) ||
        storedMatches.every((match) => match.drawDate)
      ) {
        continue;
      }

      const migratedMatches = storedMatches.map((match) => ({
        ...match,
        drawDate: match.drawDate ?? currentDate,
        winner: match.isBye ? match.winner : undefined,
        score: undefined,
        firstLegScore: undefined,
        secondLegScore: undefined,
        secondLegPenalties: undefined,
      }));
      for (const roundNumber of [1, 2, 3, 4]) {
        saveCupDraw(
          cupId,
          roundNumber,
          seasonYear,
          migratedMatches.filter((match) => match.roundNumber === roundNumber)
        );
      }
    }
  }, [
    currentDate,
    drawRevision,
    europeanQualificationEntries,
    endOfSeasonDate,
    isSecondSeason,
    seasonYear,
  ]);

  const todayFixture = useMemo(
    () => seasonFixtures.find((fixture) => fixture.date === currentDate),
    [currentDate, seasonFixtures]
  );
  const isMatchday = Boolean(todayFixture);
  const todayCupDraw = useMemo(
    () =>
      currentDate < endOfSeasonDate
        ? cupDrawEvents.find(
            (event) =>
              event.date === currentDate && !isCupDrawCompleted(event)
          ) ?? null
        : null,
    [cupDrawEvents, currentDate, drawRevision, endOfSeasonDate]
  );
  const todayEuropeanQualificationDraw = useMemo(
    () =>
      currentDate < endOfSeasonDate
        ? cupDrawEvents.find(
            (event) =>
              event.competitionId === "ucl_qualifying" &&
              event.scheduleOnly &&
              Boolean(event.drawMatches?.length) &&
              event.date >= `${seasonYear}-07-01` &&
              event.date <= currentDate &&
              (["ucl", "uel", "uecl"] as const).some((competition) => {
                const expectedMatches = getEuropeanQualificationDrawMatches(
                  europeanQualificationEntries,
                  competition,
                  event.seasonYear
                );
                if (expectedMatches.length === 0) return false;
                const storedMatches = [1, 2, 3, 4].flatMap((roundNumber) =>
                  getStoredCupDraw(
                    getEuropeanQualificationCupId(competition),
                    roundNumber,
                    event.seasonYear
                  )
                );
                return (
                  !matchesEuropeanQualificationDraw(
                    storedMatches,
                    expectedMatches
                  ) || storedMatches.some((match) => !match.drawDate)
                );
              })
          ) ?? null
        : null,
    [cupDrawEvents, currentDate, drawRevision, endOfSeasonDate, seasonYear]
  );
  const todayContinentalPlayoffDraw = useMemo(() => {
    if (currentDate >= endOfSeasonDate) return null;
    const userEuropeanEntry = europeanTeamRoster.find(
      (club) =>
        normalizeFixtureClubName(club.club_name) ===
        normalizeFixtureClubName(careerTeam.club_name)
    );
    const season = getSeasonStartYear(currentDate);
    return (["ucl", "uel", "uecl"] as const).find((competition) => {
      const isParticipant = userEuropeanEntry?.[competition] === true;
      if (!isParticipant) return false;
      const date = getEuropeanPlayoffDrawDate(competition, season);
      return Boolean(
        date &&
          date <= currentDate &&
          !getStoredContinentalPlayoffDraw(competition, season)
      );
    }) ?? null;
  }, [
    careerTeam,
    currentDate,
    drawRevision,
    endOfSeasonDate,
    europeanTeamRoster,
  ]);
  const todayContinentalKnockoutDraw = useMemo(() => {
    if (currentDate >= endOfSeasonDate) return null;
    const userEuropeanEntry = europeanTeamRoster.find(
      (club) =>
        normalizeFixtureClubName(club.club_name) ===
        normalizeFixtureClubName(careerTeam.club_name)
    );
    const season = getSeasonStartYear(currentDate);
    const rounds = [
      "round_of_16",
      "quarter_final",
      "semi_final",
    ] as const;
    for (const competition of ["ucl", "uel", "uecl"] as const) {
      const isParticipant = userEuropeanEntry?.[competition] === true;
      if (!isParticipant) continue;
      for (const round of rounds) {
        const drawDate = getEuropeanKnockoutDrawDate(
          competition,
          season,
          round
        );
        if (
          drawDate &&
          drawDate <= currentDate &&
          !getStoredContinentalKnockoutDraw(competition, season, round)
        ) {
          return { competition, round };
        }
      }
    }
    return null;
  }, [
    careerTeam,
    currentDate,
    drawRevision,
    endOfSeasonDate,
    europeanTeamRoster,
  ]);
  const isActiveCupDrawPage =
    Boolean(todayCupDraw) &&
    activeTab === "office" &&
    cupDrawTarget?.competitionId === todayCupDraw?.competitionId &&
    cupDrawTarget?.roundNumber === todayCupDraw?.roundNumber;
  const isActiveEuropeanQualificationDrawPage =
    Boolean(todayEuropeanQualificationDraw) &&
    activeTab === "office" &&
    (cupDrawTarget?.competitionId === "ucl_qualifying" ||
      cupDrawTarget?.competitionId === "uel_qualifying" ||
      cupDrawTarget?.competitionId === "uecl_qualifying") &&
    cupDrawTarget?.seasonYear === todayEuropeanQualificationDraw?.seasonYear;
  const isActiveContinentalPlayoffDrawPage =
    todayContinentalPlayoffDraw !== null &&
    activeTab === "office" &&
    continentalPlayoffDrawTarget?.competition ===
      todayContinentalPlayoffDraw &&
    continentalPlayoffDrawTarget.seasonYear ===
      getSeasonStartYear(currentDate);
  const isActiveContinentalKnockoutDrawPage =
    todayContinentalKnockoutDraw !== null &&
    activeTab === "office" &&
    continentalKnockoutDrawTarget?.competition ===
      todayContinentalKnockoutDraw?.competition &&
    continentalKnockoutDrawTarget?.round ===
      todayContinentalKnockoutDraw?.round &&
    continentalKnockoutDrawTarget.seasonYear ===
      getSeasonStartYear(currentDate);
  const isCompletedEuropeanLeaguePhaseDrawPage =
    europeanLeaguePhaseDrawTarget !== null &&
    activeTab === "office" &&
    (["ucl", "uel", "uecl"] as const).every((competition) =>
      getStoredEuropeanLeaguePhaseSchedule(
        competition,
        europeanTeamRoster,
        europeanLeaguePhaseDrawTarget.seasonYear
      )
    );
  const isActiveEuropeanLeaguePhaseDrawPage =
    europeanLeaguePhaseDrawTarget !== null &&
    activeTab === "office" &&
    europeanLeaguePhaseDrawTarget.seasonYear ===
      getSeasonStartYear(currentDate) &&
    !isCompletedEuropeanLeaguePhaseDrawPage;
  const completedCupDrawMatches = cupDrawTarget
    ? cupDrawTarget.precomputedMatches
      ? [1, 2, 3, 4].flatMap((roundNumber) =>
          getStoredCupDraw(
            cupDrawTarget.competitionId,
            roundNumber,
            cupDrawTarget.seasonYear
          )
        )
      : getStoredCupDraw(
          cupDrawTarget.competitionId,
          cupDrawTarget.roundNumber,
          cupDrawTarget.seasonYear
        )
    : [];
  const isCompletedCupDrawPage =
    cupDrawTarget !== null &&
    activeTab === "office" &&
    !todayCupDraw &&
    completedCupDrawMatches.length > 0 &&
    (cupDrawTarget.precomputedMatches
      ? completedCupDrawMatches.every((match) => Boolean(match.drawDate)) &&
        matchesEuropeanQualificationDraw(
          completedCupDrawMatches,
          cupDrawTarget.precomputedMatches
        )
      : true);
  const isCompletedContinentalPlayoffDrawPage =
    continentalPlayoffDrawTarget !== null &&
    activeTab === "office" &&
    Boolean(
      getStoredContinentalPlayoffDraw(
        continentalPlayoffDrawTarget.competition,
        continentalPlayoffDrawTarget.seasonYear
      )
    );
  const isCompletedContinentalKnockoutDrawPage =
    continentalKnockoutDrawTarget !== null &&
    activeTab === "office" &&
    Boolean(
      getStoredContinentalKnockoutDraw(
        continentalKnockoutDrawTarget.competition,
        continentalKnockoutDrawTarget.seasonYear,
        continentalKnockoutDrawTarget.round
      )
    );
  const [inMatch, setInMatch] = useState(false);
  const hasUnplayedSeasonFixtures = useMemo(
    () =>
      seasonFixtures.some(
        (fixture) =>
          fixture.date <= endOfSeasonDate && fixture.status !== "played"
      ),
    [endOfSeasonDate, seasonFixtures]
  );
  const isEndSeasonAvailable =
    currentDate >= endOfSeasonDate &&
    !todayCupDraw &&
    !todayContinentalPlayoffDraw &&
    !todayContinentalKnockoutDraw &&
    !hasUnplayedSeasonFixtures &&
    (!todayFixture || todayFixture.status === "played");
  const nextFixture = useMemo(
    () =>
      seasonFixtures
        .filter((fixture) => fixture.date >= currentDate && fixture.status !== "played")
        .sort((first, second) => first.date.localeCompare(second.date))[0],
    [currentDate, seasonFixtures]
  );
  const seasonWeek = Math.max(
    1,
    Math.floor((Date.parse(currentDate) - Date.parse(`${seasonYear}-07-01`)) / 604_800_000) + 1
  );

  const handleEuropeanQualificationDraw = () => {
    if (!todayEuropeanQualificationDraw || !europeanQualificationEntries) return;

    const qualificationDraws = (["ucl", "uel", "uecl"] as const).flatMap(
      (competition) => {
        const expectedMatches = getEuropeanQualificationDrawMatches(
          europeanQualificationEntries,
          competition,
          todayEuropeanQualificationDraw.seasonYear
        );
        if (expectedMatches.length === 0) return [];
        const drawnMatches: CupDrawMatch[] = expectedMatches.map((match) => ({
          id: match.id,
          roundNumber: match.roundNumber,
          matchIndex: match.matchIndex,
          home: match.home,
          away: match.away,
          path: match.path,
          homeFromMatchId: match.homeFromMatchId,
          awayFromMatchId: match.awayFromMatchId,
          isBye: match.isBye,
          winner: match.isBye ? match.winner : undefined,
          drawDate: currentDate,
          zone: "Open",
          neutralVenue: false,
        }));
        return [
          {
            competitionId: getEuropeanQualificationCupId(competition),
            matches: drawnMatches,
          },
        ];
      }
    );
    const pendingDraws = qualificationDraws.filter((draw) => {
      const storedMatches = [1, 2, 3, 4].flatMap((roundNumber) =>
        getStoredCupDraw(draw.competitionId, roundNumber, todayEuropeanQualificationDraw.seasonYear)
      );
      return (
        !matchesEuropeanQualificationDraw(storedMatches, draw.matches) ||
        storedMatches.some((match) => !match.drawDate)
      );
    });
    const requestedCupId = getEuropeanQualificationCupId(
      todayEuropeanQualificationDraw.competition ?? "ucl"
    );
    const primaryDraw =
      pendingDraws.find((draw) => draw.competitionId === requestedCupId) ??
      pendingDraws[0];
    if (!primaryDraw) return;
    const cupNameById = {
      ucl_qualifying: "UEFA Champions League",
      uel_qualifying: "UEFA Europa League",
      uecl_qualifying: "UEFA Conference League",
    } as const;
    setCupScheduleTarget(null);
    setContinentalPlayoffDrawTarget(null);
    setContinentalKnockoutDrawTarget(null);
    setCupDrawTarget({
      competitionId: primaryDraw.competitionId,
      seasonYear: todayEuropeanQualificationDraw.seasonYear,
      roundNumber: 1,
      cupName: cupNameById[primaryDraw.competitionId],
      precomputedMatches: primaryDraw.matches,
      additionalQualificationDraws: qualificationDraws.filter(
        (draw) => draw.competitionId !== primaryDraw.competitionId
      ),
    });
    setActiveTab("office");
  };

  const handleContinue = (
    currentHealthContext?: MatchSimulationHealthContext
  ) => {
    if (debugSkipInProgress || debugSkipControllerRef.current) return;
    const healthContext =
      currentHealthContext ??
      (injuryWorldState && staminaWorldState
        ? createMatchHealthContext(injuryWorldState, staminaWorldState)
        : undefined);
    simulateEuropeanPlayoffMatchesThroughDate(
      currentDate,
      careerTeam.club_name,
      europeanTeamRoster,
      false,
      healthContext
    );
    simulateEuropeanKnockoutMatchesThroughDate(
      currentDate,
      careerTeam.club_name,
      europeanTeamRoster,
      false,
      healthContext
    );
    simulateOtherPlayoffMatchesForDate(
      currentDate,
      careerTeam.league,
      leagueTeams,
      careerTeam.club_name,
      healthContext
    );
    measureSync("simulateBackgroundLeagues", () =>
      simulateBackgroundLeagueMatchesForDate(
        currentDate,
        seasonYear,
        backgroundLeagueRosters,
        careerTeam.league,
        careerTeam.country,
        healthContext
      )
    );
    simulateBackgroundLeaguePlayoffMatchesForDate(
      currentDate,
      seasonYear,
      backgroundLeagueRosters,
      careerTeam.league,
      careerTeam.country,
      healthContext
    );
    if (healthContext) {
      updateInjuryWorldState(() => healthContext.injuryWorldState);
      updateStaminaWorldState(() => healthContext.staminaWorldState);
    }
    if (isCompletedCupDrawPage) {
      setCupDrawTarget(null);
      setCupScheduleTarget(null);
      setActiveTab("home");
    }
    if (isCompletedContinentalPlayoffDrawPage) {
      setContinentalPlayoffDrawTarget(null);
      setActiveTab("home");
    }
    if (isCompletedContinentalKnockoutDrawPage) {
      setContinentalKnockoutDrawTarget(null);
      setActiveTab("home");
    }
    if (isCompletedEuropeanLeaguePhaseDrawPage) {
      setEuropeanLeaguePhaseDrawTarget(null);
      setActiveTab("home");
    }
    if (currentDate >= endOfSeasonDate) return;
    const [y, m, d] = currentDate.split("-").map(Number);
    const next = new Date(y, (m || 1) - 1, (d || 1) + 1);
    const yyyy = next.getFullYear();
    const mm = String(next.getMonth() + 1).padStart(2, "0");
    const dd = String(next.getDate()).padStart(2, "0");
    setCurrentDate(`${yyyy}-${mm}-${dd}`);
  };
  const handleCupDraw = () => {
    if (!todayCupDraw) return;
    setCupScheduleTarget(null);
    setContinentalPlayoffDrawTarget(null);
    setCupDrawTarget({
      competitionId: todayCupDraw.competitionId,
      seasonYear: todayCupDraw.seasonYear,
      roundNumber: todayCupDraw.roundNumber,
      cupName: todayCupDraw.cupName,
    });
    setActiveTab("office");
  };
  const handleContinentalPlayoffDraw = () => {
    if (!todayContinentalPlayoffDraw) return;
    setCupDrawTarget(null);
    setCupScheduleTarget(null);
    setContinentalPlayoffDrawTarget({
      competition: todayContinentalPlayoffDraw,
      seasonYear: getSeasonStartYear(currentDate),
    });
    setActiveTab("office");
  };
  const handleContinentalKnockoutDraw = () => {
    if (!todayContinentalKnockoutDraw) return;
    setCupDrawTarget(null);
    setCupScheduleTarget(null);
    setContinentalPlayoffDrawTarget(null);
    setContinentalKnockoutDrawTarget({
      competition: todayContinentalKnockoutDraw.competition,
      seasonYear: getSeasonStartYear(currentDate),
      round: todayContinentalKnockoutDraw.round,
    });
    setActiveTab("office");
  };
  const handleEuropeanLeaguePhaseDraw = () => {
    if (!todayEuropeanLeaguePhaseDraw) return;
    setCupDrawTarget(null);
    setCupScheduleTarget(null);
    setContinentalPlayoffDrawTarget(null);
    setContinentalKnockoutDrawTarget(null);
    setEuropeanLeaguePhaseDrawTarget({
      seasonYear: todayEuropeanLeaguePhaseDraw.seasonYear,
      drawDate: todayEuropeanLeaguePhaseDraw.date,
    });
    setActiveTab("office");
  };
  const handleOpenCupSchedule = (selection: CupScheduleSelection) => {
    setCupDrawTarget(null);
    setCupScheduleTarget(selection);
    setActiveTab("office");
  };
  const handleCloseCupDraw = () => setCupDrawTarget(null);
  const players = useMemo(
    () =>
      transferCareerStore.error
        ? databasePlayers
        : applyTransferRoster(
            databasePlayers,
            careerTeam.id,
            currentDate,
            transferCareerStore.store
          ),
    [
      careerTeam.id,
      currentDate,
      databasePlayers,
      transferCareerStore.error,
      transferCareerStore.store,
    ]
  );

  useEffect(() => {
    if (transferCareerStore.error) return;
    transferCareerStore.update((store) =>
      expireTransferNegotiations(store, currentDate)
    );
  }, [
    currentDate,
    transferCareerStore.error,
    transferCareerStore.update,
  ]);

  useEffect(() => {
    const refreshDrawStatus = () =>
      setDrawRevision((revision) => revision + 1);
    window.addEventListener(CUP_DRAW_UPDATED_EVENT, refreshDrawStatus);
    window.addEventListener(
      EUROPEAN_LEAGUE_PHASE_DRAW_UPDATED_EVENT,
      refreshDrawStatus
    );
    window.addEventListener(
      CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT,
      refreshDrawStatus
    );
    window.addEventListener(
      CONTINENTAL_KNOCKOUT_DRAW_UPDATED_EVENT,
      refreshDrawStatus
    );
    return () =>
      {
        window.removeEventListener(CUP_DRAW_UPDATED_EVENT, refreshDrawStatus);
        window.removeEventListener(
          EUROPEAN_LEAGUE_PHASE_DRAW_UPDATED_EVENT,
          refreshDrawStatus
        );
        window.removeEventListener(
          CONTINENTAL_PLAYOFF_DRAW_UPDATED_EVENT,
          refreshDrawStatus
        );
        window.removeEventListener(
          CONTINENTAL_KNOCKOUT_DRAW_UPDATED_EVENT,
          refreshDrawStatus
        );
      };
  }, []);

  useEffect(() => {
    settleCupMatchesBeforeDate(
      currentDate,
      getSeasonStartYear(currentDate),
      cupTeamRoster.length,
      careerTeam.cup_competitions
        ?.split(/[|,]/)
        .find((cup) => !/champions|europa|conference|continental|ucl|uel/i.test(cup))?.trim() ??
        "Domestic Cup",
      [...cupTeamRoster, ...europeanTeamRoster]
    );
  }, [currentDate, drawRevision, cupTeamRoster, europeanTeamRoster]);

  const handleEndSeason = async () => {
    if (
      !isEndSeasonAvailable ||
      careerTeams.length === 0 ||
      seasonTransitionInProgress.current ||
      debugSkipInProgress ||
      debugSkipControllerRef.current
    ) {
      console.warn("End season blocked at handler entry", {
        isEndSeasonAvailable,
        careerTeams: careerTeams.length,
        transitionInProgress: seasonTransitionInProgress.current,
      });
      return;
    }
    seasonTransitionInProgress.current = true;
    setSeasonTransitioning(true);
    setSeasonTransitionError(null);
    try {
      const rules = Object.values(PROMOTION_RELEGATION_RULES);
      await rebuildBackgroundLeagueStandingsThroughDate(
        currentDate,
        seasonYear,
        backgroundLeagueRosters,
        careerTeam.league,
        careerTeam.country,
        () =>
          measureSync("rebuildFinalSeasonStandings", () =>
            rebuildLeagueStandingsFromResults(
              seasonFixtures,
              careerTeam.club_name,
              currentDate,
              leagueTeams
            )
          )
      );
      const releasePlayedResultsBatch = beginPlayedResultsBatch();
      let settledPlayoffMatches = 0;
      try {
        settledPlayoffMatches = ensureLeaguePlayoffsCompleteThroughDate(
          currentDate,
          seasonYear,
          backgroundLeagueRosters,
          careerTeam.league,
          careerTeam.club_name,
          careerTeam.country
        );
      } finally {
        releasePlayedResultsBatch();
      }
      if (settledPlayoffMatches > 0) {
        setStandingsRevision((revision) => revision + 1);
      }
      if (
        !areAllLeaguePlayoffsComplete(
          backgroundLeagueRosters,
          seasonYear,
          careerTeam.league,
          careerTeam.country
        )
      ) {
        throw new Error(
          "Some scheduled promotion playoffs are still incomplete. Season transition was not applied."
        );
      }
      await flushCareerStorage();
      if (
        debugSkipCompletedSeasonRef.current !== `${saveId}:${seasonYear}`
      ) {
        await syncEuropeanMatchesThroughDate(
          currentDate,
          careerTeam.club_name,
          europeanTeamRoster,
          seasonFixtures,
          true,
          true
        );
      }
      archiveAssociationCoefficientSeason(
        careerStorage,
        saveId,
        seasonYear,
        allLeagueTeams,
        europeanTeamRoster,
        europeanQualificationEntries,
        getRecordedEuropeanFixtureResults(),
        getEuropeanCoefficientStandings(europeanTeamRoster)
      );
      const finalTables = {} as Record<EnglandLeagueId, FinalLeagueStanding[]>;
      const ratingsByTeamId = new Map<string, number>();
      const metadataByTeamId = new Map<string, ClubMovementMetadata>();
      const standingsPayload: {
        league: EnglandLeagueId;
        rows: FinalLeagueStanding[];
      }[] = [];

      for (const rule of rules) {
        const divisionTeams = careerTeams.filter(
          (club) =>
            club.country === "England" &&
            club.league === rule.name &&
            Boolean(club.club_name)
        );
        if (divisionTeams.length !== rule.teamCount) {
          throw new Error(
            `${rule.name} has ${divisionTeams.length} clubs; expected ${rule.teamCount}. Season transition was not applied.`
          );
        }
        for (const club of divisionTeams) {
          ratingsByTeamId.set(club.id, club.ovr);
          metadataByTeamId.set(club.id, {
            region: club.region,
            regionOverride: club.region_override,
            targetTier7Pool: club.target_tier7_pool,
            basedCity: club.based_city,
          });
        }

        const expectedMatches = (rule.teamCount - 1) * 2;
        const actualRows = getLeagueStandings(
          divisionTeams.map((club) => club.club_name),
          rule.name
        );
        const incompleteRows = actualRows.filter(
          (row) => row.played < expectedMatches
        );
        if (
          actualRows.length !== rule.teamCount ||
          incompleteRows.length > 0
        ) {
          const incompleteSummary = incompleteRows
            .map((row) => `${row.club}: ${row.played}/${expectedMatches}`)
            .join(", ");
          throw new Error(
            `${rule.name} has incomplete standings (${actualRows.length}/${rule.teamCount} clubs${incompleteSummary ? `; ${incompleteSummary}` : ""}). Season transition was not applied.`
          );
        }
        const finalTable = actualRows.map((row) => {
          const club = divisionTeams.find(
            (divisionTeam) => divisionTeam.club_name === row.club
          );
          if (!club) {
            throw new Error(
              `Could not map ${row.club} to its career team record.`
            );
          }
          return {
            teamId: club.id,
            club: row.club,
            position: row.pos,
            played: row.played,
            won: row.won,
            drawn: row.drawn,
            lost: row.lost,
            goalsFor: row.gf,
            goalsAgainst: row.ga,
            points: row.pts,
          };
        });
        finalTables[rule.id] = finalTable;
        standingsPayload.push({ league: rule.id, rows: finalTable });
      }

      const premierLeagueTable = finalTables.premier_league;
      if (!premierLeagueTable || premierLeagueTable.length === 0) {
        throw new Error(
          "The Premier League final table is unavailable for European qualification."
        );
      }
      const eflCupFinalRound =
        EFL_CUP_RULES.rounds[EFL_CUP_RULES.rounds.length - 1];
      const eflCupFinalMatches = getStoredCupDraw(
        "efl_cup",
        eflCupFinalRound.round,
        seasonYear
      );
      const eflCupWinner =
        eflCupFinalMatches.length === 1
          ? eflCupFinalMatches[0].winner
          : undefined;
      const internationalQualificationTables = backgroundLeagueRosters
        .filter(
          (division) => division.tier === 1 && division.country !== "England"
        )
        .map((division) => {
          const rows = getLeagueStandings(
            division.teams,
            division.leagueName,
            undefined,
            false,
            true,
            division.country
          );
          const expectedMatches = (division.teams.length - 1) * 2;
          const incompleteRows = rows.filter(
            (row) => row.played < expectedMatches
          );
          if (
            rows.length !== division.teams.length ||
            incompleteRows.length > 0
          ) {
            throw new Error(
              `${division.country} ${division.leagueName} has incomplete final standings.`
            );
          }
          return {
            country: division.country,
            rows: rows.map(({ club, pos }) => ({ club, pos })),
          };
        });
      const domesticQualificationEntries =
        buildEuropeanQualificationEntries([
          {
            country: "England",
            rows: premierLeagueTable.map((row) => ({
              club: row.club,
              pos: row.position,
            })),
          },
          ...internationalQualificationTables,
        ], eflCupWinner);
      const titleHolderRoutes: Array<{
        source: EuropeanCompetitionId;
        target: EuropeanCompetitionId;
      }> = [
        { source: "ucl", target: "ucl" },
        { source: "uel", target: "ucl" },
        { source: "uecl", target: "uel" },
      ];
      const titleHolderPlaces = titleHolderRoutes.flatMap(
        ({ source, target }) => {
          const champion = getRecordedEuropeanCompetitionChampion(
            source,
            seasonYear
          );
          if (!champion) return [];
          const championClub = europeanTeamRoster.find(
            (club) =>
              normalizeFixtureClubName(club.club_name) ===
              normalizeFixtureClubName(champion)
          );
          if (!championClub) {
            throw new Error(
              `European title holder ${champion} is missing from the club database.`
            );
          }
          return [
            {
              competition: target,
              country: championClub.country,
              club: champion,
            },
          ];
        }
      );
      const nextEuropeanQualificationEntries = applyEuropeanTitleHolderPlaces(
        domesticQualificationEntries,
        titleHolderPlaces
      );
      const qualificationSimulation = simulateEuropeanQualificationEntries(
        nextEuropeanQualificationEntries,
        seasonYear + 1
      );
      const resolvedEuropeanQualificationEntries =
        qualificationSimulation.entries;
      const leaguePhasePlaces: EuropeanQualificationSnapshot = {
        ucl: resolvedEuropeanQualificationEntries.ucl
          .filter(
            (entry) =>
              entry.qualificationStatus === "direct" ||
              entry.qualificationStatus === "qualified"
          )
          .map((entry) => entry.club),
        uel: resolvedEuropeanQualificationEntries.uel
          .filter(
            (entry) =>
              entry.qualificationStatus === "direct" ||
              entry.qualificationStatus === "qualified"
          )
          .map((entry) => entry.club),
        uecl: resolvedEuropeanQualificationEntries.uecl
          .filter(
            (entry) =>
              entry.qualificationStatus === "direct" ||
              entry.qualificationStatus === "qualified"
          )
          .map((entry) => entry.club),
      };
      const nextEuropeanRoster = buildNextEuropeanRoster(
        europeanTeamRoster,
        leaguePhasePlaces,
        true
      );
      const nextSeasonQualifications: EuropeanQualificationSnapshot = {
        ucl: nextEuropeanRoster
          .filter((club) => club.ucl)
          .map((club) => club.club_name),
        uel: nextEuropeanRoster
          .filter((club) => club.uel)
          .map((club) => club.club_name),
        uecl: nextEuropeanRoster
          .filter((club) => club.uecl)
          .map((club) => club.club_name),
        entries: resolvedEuropeanQualificationEntries,
      };
      await saveEuropeanQualifications(
        saveId,
        seasonYear + 1,
        nextSeasonQualifications
      );

      const activePlayoffRule = rules.find(
        (rule) => rule.name === careerTeam.league
      );
      const recordedPlayoffTies: Partial<
        Record<EnglandLeagueId, PlayoffTie[]>
      > = {};
      if (activePlayoffRule) {
        recordedPlayoffTies[activePlayoffRule.id] =
          getLeaguePlayoffFixtures(
            careerTeam.league,
            leagueTeams,
            seasonYear
          )
            .filter(
              (fixture) =>
                fixture.playoffRound && fixture.playoffWinner
            )
            .map((fixture) => {
              const home = careerTeams.find(
                (club) => club.club_name === fixture.homeTeam
              );
              const away = careerTeams.find(
                (club) => club.club_name === fixture.awayTeam
              );
              const winner = careerTeams.find(
                (club) => club.club_name === fixture.playoffWinner
              );
              if (!home || !away || !winner || !fixture.playoffRound) {
                throw new Error(
                  `Could not map playoff result ${fixture.id} to career teams.`
                );
              }
              return {
                league: activePlayoffRule.id,
                stage: fixture.playoffRound,
                homeTeamId: home.id,
                awayTeamId: away.id,
                winnerTeamId: winner.id,
              };
            });
      }
      const movementResult = calculateSeasonMovements(
        finalTables,
        metadataByTeamId,
        ratingsByTeamId,
        `${saveId}-${seasonYear}`,
        recordedPlayoffTies
      );
      const finalCareerLeagueTable = getLeagueStandings(
        leagueTeams,
        careerTeam.league
      );
      const championRecords: SeasonChampionRecord[] = [];
      const savedChampionKeys = new Set(
        loadSeasonChampionRecords(careerStorage, saveId).map(
          (record) => `${record.seasonYear}:${record.competitionId}`
        )
      );
      const competitionSlug = (value: string) =>
        value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

      const leagueRosters = new Map<
        string,
        {
          country: string;
          leagueName: string;
          tier: number;
          teams: Set<string>;
        }
      >();
      const addLeagueTeam = (club: {
        country?: string;
        league?: string;
        tier?: number;
        club_name?: string;
      }) => {
        if (!club.country || !club.league || !club.club_name) return;
        const key = `${club.country}:${club.league}`;
        let division = leagueRosters.get(key);
        if (!division) {
          division = {
            country: club.country,
            leagueName: club.league,
            tier: club.tier ?? 1,
            teams: new Set<string>(),
          };
          leagueRosters.set(key, division);
        }
        division.tier = Math.min(division.tier, club.tier ?? 1);
        division.teams.add(club.club_name);
      };
      for (const division of backgroundLeagueRosters) {
        for (const club of division.teams) {
          addLeagueTeam({
            country: division.country,
            league: division.leagueName,
            tier: division.tier,
            club_name: club,
          });
        }
      }
      for (const club of allLeagueTeams) addLeagueTeam(club);

      for (const division of leagueRosters.values()) {
        const teams = [...division.teams];
        if (teams.length < 2) continue;
        const rows = getLeagueStandings(
          teams,
          division.leagueName,
          undefined,
          false,
          division.tier === 1,
          division.country
        );
        const expectedMatches = (teams.length - 1) * 2;
        if (
          rows.length !== teams.length ||
          rows.some((row) => row.played < expectedMatches) ||
          !rows[0]?.club
        ) {
          continue;
        }
        championRecords.push({
          seasonYear,
          competitionId: `league:${competitionSlug(division.country)}:${competitionSlug(division.leagueName)}`,
          competitionName: division.leagueName,
          competitionType: "league",
          country: division.country,
          championClub: rows[0].club,
        });
      }

      const addCupChampion = (
        competitionId: CupCompetitionId,
        competitionName: string,
        country: string,
        finalRound: number
      ) => {
        const finalMatches =
          competitionId === "efl_cup"
            ? eflCupFinalMatches
            : getStoredCupDraw(competitionId, finalRound, seasonYear);
        const champion = finalMatches.length === 1
          ? finalMatches[0].winner
          : undefined;
        if (!champion) return;
        championRecords.push({
          seasonYear,
          competitionId: `domestic-cup:${competitionSlug(country)}:${competitionSlug(competitionName)}`,
          competitionName,
          competitionType: "domestic-cup",
          country,
          championClub: champion,
        });
      };

      const faCupFinalRound =
        FA_CUP_RULES.rounds[FA_CUP_RULES.rounds.length - 1];
      addCupChampion("fa_cup", FA_CUP_RULES.name, "England", faCupFinalRound.round);
      addCupChampion(
        "efl_cup",
        EFL_CUP_RULES.name,
        "England",
        eflCupFinalRound.round
      );
      const domesticCupName = getDomesticCupNamesForLeague(
        allLeagueTeams,
        careerTeam.country,
        careerTeam.league,
        careerTeam.cup_competitions
      ).find((name) => !/fa cup|carabao|efl cup/i.test(name));
      if (domesticCupName) {
        const domesticCupRules = getDomesticCupRules(
          domesticCupName,
          cupTeamRoster.length || 18
        );
        const domesticCupFinal =
          domesticCupRules.rounds[domesticCupRules.rounds.length - 1];
        addCupChampion(
          "domestic_cup",
          domesticCupName,
          careerTeam.country,
          domesticCupFinal.round
        );
      }

      const domesticCupTeamsByCountry = new Map<
        string,
        {
          teams: Map<string, { club_name: string; ovr?: number }>;
          leagues: { name: string; tier: number }[];
        }
      >();
      for (const club of allLeagueTeams) {
        if (!club.country || !club.league || !club.club_name) continue;
        let country = domesticCupTeamsByCountry.get(club.country);
        if (!country) {
          country = { teams: new Map(), leagues: [] };
          domesticCupTeamsByCountry.set(club.country, country);
        }
        country.teams.set(club.club_name, {
          club_name: club.club_name,
          ovr: club.ovr,
        });
        if (!country.leagues.some((league) => league.name === club.league)) {
          country.leagues.push({
            name: club.league,
            tier: club.tier ?? 1,
          });
        }
      }
      for (const [countryName, countryData] of domesticCupTeamsByCountry) {
        const primaryLeague = [...countryData.leagues].sort(
          (first, second) => first.tier - second.tier
        )[0];
        if (!primaryLeague) continue;
        const cupNames = getDomesticCupNamesForLeague(
          allLeagueTeams,
          countryName,
          primaryLeague.name,
          countryName === careerTeam.country
            ? careerTeam.cup_competitions
            : undefined
        ).filter((name) => !/fa cup|carabao|efl cup/i.test(name));
        if (cupNames.length === 0) continue;

        const countryTeams = [...countryData.teams.values()];
        for (const cupName of cupNames) {
          const competitionId = `domestic-cup:${competitionSlug(countryName)}:${competitionSlug(cupName)}`;
          if (
            championRecords.some(
              (record) =>
                record.seasonYear === seasonYear &&
                record.competitionId === competitionId
            )
          ) {
            continue;
          }
          await new Promise<void>((resolve) => setTimeout(resolve, 0));
          const simulatedRounds = simulateDomesticCupBracket(
            countryName,
            cupName,
            seasonYear,
            countryTeams,
            !hasSecondDivision(
              [...careerTeams, ...allLeagueTeams],
              countryName
            )
          );
          const finalMatch =
            simulatedRounds[simulatedRounds.length - 1]?.matches[0];
          const score = finalMatch?.score
            ? /^(\d+)-(\d+)(?: \((\d+)-(\d+)p\))?$/.exec(
                finalMatch.score
              )
            : null;
          const championClub =
            score && finalMatch
              ? Number(score[1]) !== Number(score[2])
                ? Number(score[1]) > Number(score[2])
                  ? finalMatch.home
                  : finalMatch.away
                : score[3] && score[4]
                  ? Number(score[3]) > Number(score[4])
                    ? finalMatch.home
                    : finalMatch.away
                  : undefined
              : undefined;
          if (!championClub) continue;
          championRecords.push({
            seasonYear,
            competitionId,
            competitionName: cupName,
            competitionType: "domestic-cup",
            country: countryName,
            championClub,
          });
        }
      }

      const continentalChampions: {
        competitionId: EuropeanCompetitionId;
        name: string;
      }[] = [
        { competitionId: "ucl", name: "UEFA Champions League" },
        { competitionId: "uel", name: "UEFA Europa League" },
        { competitionId: "uecl", name: "UEFA Conference League" },
      ];
      for (const competition of continentalChampions) {
        const champion = getRecordedEuropeanCompetitionChampion(
          competition.competitionId,
          seasonYear
        );
        if (!champion) continue;
        championRecords.push({
          seasonYear,
          competitionId: `continental:${competition.competitionId}`,
          competitionName: competition.name,
          competitionType: "continental",
          country: "Europe",
          championClub: champion,
        });
      }

      for (const savedSeason of loadCareerSeasonRecords(careerStorage, saveId)) {
        if (savedSeason.seasonYear >= seasonYear) continue;
        for (const trophy of savedSeason.trophies) {
          const isLeagueTitle = trophy === savedSeason.league;
          const continentalId =
            /champions|ucl/i.test(trophy)
              ? "ucl"
              : /europa|uel/i.test(trophy)
                ? "uel"
                : /conference|uecl/i.test(trophy)
                  ? "uecl"
                  : undefined;
          const competitionId = isLeagueTitle
            ? `league:${competitionSlug(savedSeason.country)}:${competitionSlug(trophy)}`
            : continentalId
              ? `continental:${continentalId}`
              : `domestic-cup:${competitionSlug(savedSeason.country)}:${competitionSlug(trophy)}`;
          const key = `${savedSeason.seasonYear}:${competitionId}`;
          if (savedChampionKeys.has(key)) continue;
          championRecords.push({
            seasonYear: savedSeason.seasonYear,
            competitionId,
            competitionName: trophy,
            competitionType: isLeagueTitle
              ? "league"
              : continentalId
                ? "continental"
                : "domestic-cup",
            country: continentalId ? "Europe" : savedSeason.country,
            championClub: savedSeason.clubName,
          });
          savedChampionKeys.add(key);
        }
      }

      saveSeasonChampionRecords(careerStorage, saveId, championRecords);
      saveCareerSeasonRecord(
        careerStorage,
        saveId,
        createCareerSeasonRecord({
          seasonYear,
          clubName: careerTeam.club_name,
          country: careerTeam.country,
          league: careerTeam.league,
          fixtures: seasonFixtures,
          leagueChampion:
            normalizeFixtureClubName(finalCareerLeagueTable[0]?.club ?? "") ===
            normalizeFixtureClubName(careerTeam.club_name),
        })
      );
      await playerStatsBackfillRef.current?.("career");
      const fixtureIdsWithoutStats = findFixtureIdsWithoutStats(
        seasonFixtures,
        parsePlayerMatchRecords(
          careerStorage.getItem(`matchday_player_stats_v1:${saveId}`)
        ),
        careerTeam.id,
        seasonYear
      );
      if (fixtureIdsWithoutStats.length > 0) {
        throw new Error(
          `Player statistics are missing for ${fixtureIdsWithoutStats.length} played fixtures. Season transition was not applied.`
        );
      }
      const api = window.matchdayApi;
      if (!api?.applySeasonTransition || !api.getCareerTeams) {
        throw new Error("Career season transition API is unavailable.");
      }
      await archiveHeadToHeadFixtures(
        saveId,
        careerTeam.club_name,
        seasonFixtures
      );
      await flushCareerStorage();
      const releaseTransitionStorageBatch = beginCareerStorageBatch();
      let result: Awaited<ReturnType<typeof api.applySeasonTransition>>;
      try {
        result = await api.applySeasonTransition({
          saveId,
          seasonYear,
          seed: `${saveId}-${seasonYear}`,
          standings: standingsPayload,
          playoffTies: movementResult.playoffTies,
          movements: movementResult.movements,
        });
        updateCareerStorageRevision(saveId, result.saveRevision);
      } finally {
        await releaseTransitionStorageBatch();
      }
      invalidateOfficeRequests(saveId);
      const updatedTeams = await api.getCareerTeams(saveId);
      const selectedTeam = findCareerClub(updatedTeams, careerTeam.id);
      if (!selectedTeam) {
        throw new Error(
          `Club ${careerTeam.club_name} is missing after season transition.`
        );
      }
      resetCareerMatchData();
      setCareerTeams(updatedTeams);
      setCareerTeam(selectedTeam);
      setEuropeanTeamRoster(nextEuropeanRoster);
      setEuropeanQualificationEntries(resolvedEuropeanQualificationEntries);
      setCupTeamRoster(
        updatedTeams
          .filter(
            (club) =>
              club.country === selectedTeam.country &&
              Boolean(club.league) &&
              Boolean(club.club_name)
          )
          .map(({
            country,
            league,
            tier,
            club_name,
            ovr,
            based_city,
            region,
            target_tier7_pool,
            region_override,
          }) => ({
            country,
            league,
            tier,
            club_name,
            ovr,
            based_city,
            region,
            targetTier7Pool: target_tier7_pool,
            regionOverride: region_override,
          }))
      );
      setLeagueTeams(
        updatedTeams
          .filter(
            (club) =>
              club.country === selectedTeam.country &&
              club.league === selectedTeam.league
          )
          .map((club) => club.club_name)
      );
      const nextSeasonDate = `${seasonYear + 1}-07-01`;
      setCurrentDate(nextSeasonDate);
      setDrawRevision((revision) => revision + 1);
      if (result.alreadyApplied) {
        console.info(`Season ${seasonYear} was already transitioned; career roster reloaded.`);
      }
    } catch (error) {
      console.error("End season failed", error);
      setSeasonTransitionError(
        error instanceof Error ? error.message : "Season transition failed."
      );
    } finally {
      seasonTransitionInProgress.current = false;
      setSeasonTransitioning(false);
    }
  };

  useEffect(() => {
    return () => {
      resetCareerMatchData({ preserveDraws: true });
    };
  }, []);

  useEffect(() => {
    let active = true;
    setDatabasePlayers([]);
    setPlayersLoading(true);
    setPlayersError(null);
    const getPlayersByClub = window.matchdayApi?.getPlayersByClub;
    if (!getPlayersByClub) {
      const error = new Error("Player data API is unavailable.");
      setPlayersError(error.message);
      setPlayersLoading(false);
      console.error("Could not load career squad contract data.", error);
      return () => {
        active = false;
      };
    }

    getPlayersByClub(careerTeam.id, startDate || "2026-07-01")
      .then((rows) => {
        if (active) setDatabasePlayers(rows as PlayerRow[]);
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message =
          error instanceof Error ? error.message : "Unknown player data error.";
        setPlayersError(message);
        console.error("Could not load career squad contract data.", error);
      })
      .finally(() => {
        if (active) setPlayersLoading(false);
      });
    return () => {
      active = false;
    };
  }, [careerTeam.id, startDate]);

  useEffect(() => {
    if (
      playersLoading ||
      !worldPlayersLoaded ||
      databasePlayers.length === 0
    ) {
      return;
    }
    let active = true;
    const request = playerStatsBackfillRequest;
    const fillMissingPlayerMatchStats = async (
      isActive: () => boolean,
      scope: "career" | "full" = "full"
    ) => {
      try {
        await initializeCareerStorage(saveId);
        if (!isActive()) return;
        if (worldPlayersError) {
          throw new Error(worldPlayersError);
        }
        if (
          europeanTeamRosterLoading ||
          europeanTeamRosterError ||
          europeanTeamRoster.length === 0
        ) {
          return;
        }
        const fixturesForStats = seasonFixturesRef.current;
        const key = `matchday_player_stats_v1:${saveId}`;
        let records = parsePlayerMatchRecords(careerStorage.getItem(key));

        records = records.map((record) => {
          return rebalanceScoreEstimateRecord(record);
        });

        for (const fixture of fixturesForStats) {
          if (fixture.status !== "played" || !fixture.score) continue;
          const fixtureSeasonYear = getSeasonStartYear(fixture.date);
          const fixtureRoster = transferCareerStore.error
            ? databasePlayers
            : applyTransferRoster(
                databasePlayers,
                careerTeam.id,
                fixture.date,
                transferCareerStore.store
              );
          const existing = records.find(
            (record) =>
              record.teamId === careerTeam.id &&
              record.seasonYear === fixtureSeasonYear &&
              record.fixtureId === fixture.id
          );
          if (
            existing?.players.length &&
            !needsSubstituteAppearanceBackfill(
              existing,
              fixtureRoster.length
            )
          ) {
            continue;
          }

          const estimate = createScoreBasedPlayerMatchRecord(
            careerTeam.id,
            fixtureRoster,
            fixture,
            fixtureSeasonYear,
            manager?.formation,
            records
          );
          if (!estimate) continue;
          records = upsertPlayerMatchRecord(records, estimate);
        }

        const persistRecords = () => {
          const latestRecords = parsePlayerMatchRecords(
            careerStorage.getItem(key)
          );
          const mergedRecords = mergePlayerMatchRecords(
            latestRecords,
            records
          );
          if (JSON.stringify(mergedRecords) !== JSON.stringify(latestRecords)) {
            careerStorage.setItem(
              key,
              serializePlayerMatchRecords(mergedRecords)
            );
            setPlayerStatsSaveError(null);
            window.dispatchEvent(new Event(PLAYER_STATS_UPDATED_EVENT));
          }
          return mergedRecords;
        };

        records = persistRecords();
        if (scope === "career") return;

        const teamRowsById = new Map<string, TeamOption>();
        for (const club of allLeagueTeams) {
          if (club.id) teamRowsById.set(club.id, club);
        }
        for (const club of careerTeams) {
          if (club.id) teamRowsById.set(club.id, club);
        }
        const teamRows = [...teamRowsById.values()];
        if (teamRows.length > 0) {
          const teamByName = new Map(
            teamRows
              .filter((team) => team.club_name)
              .map((team) => [normalizeFixtureClubName(team.club_name), team])
          );
          const leagueTeamNames = teamRows
            .filter(
              (club) =>
                club.country === careerTeam.country &&
                club.league === careerTeam.league
            )
            .map((club) => club.club_name);
          const playersByClubId = new Map<string, PlayerRow[]>();
          for (const player of worldPlayerRows) {
            const roster = playersByClubId.get(player.club_id) ?? [];
            roster.push(player);
            playersByClubId.set(player.club_id, roster);
          }
          const rosterCache = new Map<string, PlayerRow[]>();
          for (const club of teamRows) {
            rosterCache.set(
              normalizeFixtureClubName(club.club_name),
              playersByClubId.get(club.id ?? "") ?? []
            );
          }

          for (const fixture of fixturesForStats) {
            if (
              fixture.status !== "played" ||
              !fixture.score ||
              fixture.comp !== "league"
            ) {
              continue;
            }
            const matchSeasonYear = getSeasonStartYear(fixture.date);
            for (const side of [
              {
                clubName: fixture.homeTeam,
                opponentName: fixture.awayTeam,
                isHome: true,
              },
              {
                clubName: fixture.awayTeam,
                opponentName: fixture.homeTeam,
                isHome: false,
              },
            ]) {
              const team = teamByName.get(
                normalizeFixtureClubName(side.clubName)
              );
              const baseRoster = rosterCache.get(
                normalizeFixtureClubName(side.clubName)
              );
              if (!team || !baseRoster || baseRoster.length === 0) continue;
              const existing = records.find(
                (record) =>
                  record.teamId === team.id &&
                  getPlayerMatchSeasonYear(record) === matchSeasonYear &&
                  record.fixtureId === fixture.id
              );
              if (
                existing?.players.length &&
                !needsSubstituteAppearanceBackfill(
                  existing,
                  baseRoster.length
                )
              ) {
                continue;
              }

              const roster = transferCareerStore.error
                ? baseRoster
                : applyTransferRoster(
                    baseRoster,
                    team.id,
                    fixture.date,
                    transferCareerStore.store
                  );
              const estimate = createScoreBasedRecordedLeagueMatch(
                team.id,
                roster,
                fixture.id,
                fixture.date,
                matchSeasonYear,
                fixture.compName,
                fixture.homeTeam,
                fixture.awayTeam,
                side.isHome,
                fixture.score,
                "4-3-3",
                records
              );
              if (!estimate) continue;
              records = upsertPlayerMatchRecord(records, estimate);
            }
          }

          const processedMatchIds = new Set<string>();
          for (const fixture of fixturesForStats) {
            if (fixture.status !== "played" || !fixture.date) continue;
            const matches = getOtherMatchesForDate(
              fixture.date,
              careerTeam.club_name,
              fixture.opponent,
              false,
              fixture.leagueTeams ?? leagueTeamNames
            );
            for (const match of matches) {
              if (processedMatchIds.has(match.id)) continue;
              processedMatchIds.add(match.id);
              const recorded = getRecordedFixtureResult(match.id);
              const score = recorded?.score ?? match.score;
              if (!score) continue;

              for (const side of [
                {
                  clubName: match.home,
                  isHome: true,
                  opponent: match.away,
                },
                {
                  clubName: match.away,
                  isHome: false,
                  opponent: match.home,
                },
              ]) {
                const team = teamByName.get(
                  normalizeFixtureClubName(side.clubName)
                );
                const baseRoster = rosterCache.get(
                  normalizeFixtureClubName(side.clubName)
                );
                if (!team || !baseRoster || baseRoster.length === 0) continue;
                const roster = transferCareerStore.error
                  ? baseRoster
                  : applyTransferRoster(
                      baseRoster,
                      team.id,
                      match.date,
                      transferCareerStore.store
                    );
                const matchSeasonYear = getSeasonStartYear(match.date);
                const existing = records.find(
                  (record) =>
                    record.teamId === team.id &&
                    record.seasonYear === matchSeasonYear &&
                    record.fixtureId === match.id
                );
                if (
                  existing?.players.length &&
                  !needsSubstituteAppearanceBackfill(
                    existing,
                    baseRoster.length
                  )
                ) {
                  continue;
                }

                const estimate = createScoreBasedRecordedLeagueMatch(
                  team.id,
                  roster,
                  match.id,
                  match.date,
                  matchSeasonYear,
                  careerTeam.league,
                  match.home,
                  match.away,
                  side.isHome,
                  score,
                  "4-3-3",
                  records
                );
                if (!estimate) continue;
                records = upsertPlayerMatchRecord(records, estimate);
              }
            }
          }

          const relevantClubNames = new Set(
            [
              ...leagueTeamNames,
              ...careerTeams
                .filter((team) => team.country === careerTeam.country)
                .map((team) => team.club_name),
              ...europeanTeamRoster.map((team) => team.club_name),
            ].map(normalizeFixtureClubName)
          );
          const relevantTeams = teamRows.filter(
            (team) =>
              team.club_name &&
              relevantClubNames.has(normalizeFixtureClubName(team.club_name))
          );
          const pendingCompetitionFixtures = new Map<
            string,
            { team: (typeof teamRows)[number]; fixtures: FixtureItem[] }
          >();
          const existingFixtureKeys = new Set(
            records
              .filter(
                (record) =>
                  record.players.length > 0 &&
                  !needsScoreEstimateRefresh(
                    record
                  )
              )
              .map(
                (record) =>
                  `${record.teamId}:${getPlayerMatchSeasonYear(record)}:${record.fixtureId}`
              )
          );

          for (const club of relevantTeams) {
            const clubLeagueTeams = teamRows
              .filter(
                (team) =>
                  team.country === club.country &&
                  team.league === club.league &&
                  Boolean(team.club_name)
              )
              .map((team) => team.club_name);
            const europeanEntry = europeanTeamRoster.find(
              (entry) =>
                normalizeFixtureClubName(entry.club_name) ===
                normalizeFixtureClubName(club.club_name)
            );
            const clubFixtures = generateLeagueFixtures(
              club.club_name,
              club.league,
              club.cup_competitions ??
                (club.country === careerTeam.country
                  ? careerTeam.cup_competitions
                  : ""),
              club.stadium_name,
              clubLeagueTeams.length > 0
                ? clubLeagueTeams
                : [club.club_name],
              seasonYear,
              {
                ucl: europeanEntry?.ucl ?? club.ucl,
                uel: europeanEntry?.uel ?? club.uel,
                uecl: europeanEntry?.uecl ?? club.uecl,
              },
              europeanTeamRoster,
              europeanQualificationEntries
            );
            const missingFixtures = getPlayedNonLeagueFixtures(
              clubFixtures
            ).filter((fixture) => {
              const fixtureSeasonYear = getSeasonStartYear(fixture.date);
              return !existingFixtureKeys.has(
                `${club.id}:${fixtureSeasonYear}:${fixture.id}`
              );
            });
            if (missingFixtures.length > 0) {
              pendingCompetitionFixtures.set(club.id, {
                team: club,
                fixtures: missingFixtures,
              });
            }
          }

          for (const { team, fixtures } of pendingCompetitionFixtures.values()) {
            const baseRoster = rosterCache.get(
              normalizeFixtureClubName(team.club_name)
            );
            if (!baseRoster || baseRoster.length === 0) continue;
            for (const fixture of fixtures) {
              const fixtureSeasonYear = getSeasonStartYear(fixture.date);
              const existing = records.find(
                (record) =>
                  record.teamId === team.id &&
                  getPlayerMatchSeasonYear(record) === fixtureSeasonYear &&
                  record.fixtureId === fixture.id
              );
              if (
                existing?.players.length &&
                !needsSubstituteAppearanceBackfill(
                  existing,
                  baseRoster.length
                )
              ) {
                continue;
              }
              const roster = transferCareerStore.error
                ? baseRoster
                : applyTransferRoster(
                    baseRoster,
                    team.id,
                    fixture.date,
                    transferCareerStore.store
                  );
              const estimate = createScoreBasedPlayerMatchRecord(
                team.id,
                roster,
                fixture,
                fixtureSeasonYear,
                "4-3-3",
                records
              );
              if (!estimate) continue;
              records = upsertPlayerMatchRecord(records, estimate);
              existingFixtureKeys.add(
                `${team.id}:${fixtureSeasonYear}:${fixture.id}`
              );
            }
          }
        }

        if (!isActive()) return;
        persistRecords();
        await flushCareerStorage();
      } catch (error) {
        if (!isActive()) return;
        const message =
          error instanceof Error
            ? error.message
            : "Unknown player stats storage error.";
        setPlayerStatsSaveError(message);
        console.error("Could not fill missing player match stats.", error);
      }
    };

    const runPlayerStatsBackfill = (
      scope: "career" | "full" = "full"
    ) => fillMissingPlayerMatchStats(() => true, scope);
    playerStatsBackfillRef.current = runPlayerStatsBackfill;
    if (!request || request.signal.aborted) {
      return () => {
        active = false;
        if (playerStatsBackfillRef.current === runPlayerStatsBackfill) {
          playerStatsBackfillRef.current = null;
        }
      };
    }

    const runToken = {};
    playerStatsBackfillRunRef.current = runToken;
    void fillMissingPlayerMatchStats(
      () => active && !request.signal.aborted
    ).finally(() => {
      if (playerStatsBackfillRunRef.current !== runToken) return;
      playerStatsBackfillRunRef.current = null;
      if (playerStatsBackfillRequestRef.current === request) {
        playerStatsBackfillRequestRef.current = null;
        setPlayerStatsBackfillRequest((current) =>
          current === request ? null : current
        );
      }
    });
    return () => {
      active = false;
      if (playerStatsBackfillRunRef.current === runToken) {
        playerStatsBackfillRunRef.current = null;
        if (playerStatsBackfillRef.current === runPlayerStatsBackfill) {
          playerStatsBackfillRef.current = null;
        }
      }
    };
  }, [
    allLeagueTeams,
    careerTeam.country,
    careerTeam.cup_competitions,
    careerTeam.id,
    careerTeam.league,
    careerTeams,
    europeanQualificationEntries,
    europeanTeamRoster,
    europeanTeamRosterError,
    europeanTeamRosterLoading,
    databasePlayers,
    manager?.formation,
    playersLoading,
    saveId,
    userResultsVersion,
    seasonYear,
    transferCareerStore.error,
    transferCareerStore.store,
    playerStatsBackfillRequest,
    worldPlayersError,
    worldPlayersLoaded,
  ]);

  const dict = t as unknown as Record<string, string>;
  const cancelDebugSkip = () => {
    const controller = debugSkipControllerRef.current;
    if (!controller || controller.signal.aborted) return;
    controller.abort();
    setDebugSkipProgress((current) =>
      current ? { ...current, phase: "Cancelling…" } : current
    );
  };
  const handleDebugSkipToEndSeason = async () => {
    if (
      seasonTransitionInProgress.current ||
      debugSkipControllerRef.current ||
      debugSkipInProgress
    ) {
      return;
    }

    const controller = new AbortController();
    const startedAt = performance.now();
    const initialPlayedResultCount = getPlayedResultsCount();
    const initialResultsVersion = getUserResultsVersion();
    const runMetrics: DebugSkipRunMetrics = {
      startedAt,
      initialPlayedResultCount,
      initialStorageMetrics: getCareerStorageWriteMetrics(),
      simulatedCupMatches: 0,
      persistedEntries: 0,
    };
    let simulatedCupMatches = 0;
    let persistedEntries = 0;
    let catchUpScheduled = false;
    let wasCancelled = false;
    let failure: unknown;
    let lastProgressAt = 0;
    let lastProgressPhase = "";
    debugSkipControllerRef.current = controller;
    debugSkipRunMetricsRef.current = runMetrics;
    setDebugSkipProgress({
      phase: "Preparing",
      completed: 0,
      total: 0,
      simulatedMatches: 0,
    });
    setDebugSkipInProgress(true);
    setDebugSkipError(null);

    const publishProgress = (
      progress: DebugSkipProgress,
      force = false
    ) => {
      const now = performance.now();
      if (
        force ||
        progress.phase !== lastProgressPhase ||
        now - lastProgressAt >= 250 ||
        (progress.total > 0 && progress.completed >= progress.total)
      ) {
        lastProgressAt = now;
        lastProgressPhase = progress.phase;
        setDebugSkipProgress(progress);
      }
    };
    const ensureNotCancelled = () => {
      if (controller.signal.aborted) {
        throw new DOMException("End-season skip cancelled.", "AbortError");
      }
    };
    const releaseStorageBatch = beginCareerStorageBatch();
    const releaseEventBatch = beginCareerEventBatch();
    const releasePlayedResultsBatch = beginPlayedResultsBatch();

    try {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      ensureNotCancelled();
      simulatedCupMatches = await simulateCupDrawsThroughDateInBatches(
        cupDrawEvents,
        endOfSeasonDate,
        cupTeamRoster,
        europeanTeamRoster,
        {
          signal: controller.signal,
          onProgress: (completed, total, simulatedMatches) => {
            simulatedCupMatches = simulatedMatches;
            publishProgress({
              phase: "Drawing Competitions",
              completed,
              total,
              simulatedMatches,
            });
          },
        }
      );
      ensureNotCancelled();
      publishProgress(
        {
          phase: "Simulating European Matches",
          completed: 0,
          total: 0,
          simulatedMatches: simulatedCupMatches,
        },
        true
      );
      await syncEuropeanMatchesThroughDate(
        endOfSeasonDate,
        careerTeam.club_name,
        europeanTeamRoster,
        seasonFixtures,
        true,
        true,
        undefined,
        controller.signal,
        {
          onProgress: (processedMatches) =>
            publishProgress({
              phase: "Simulating European Matches",
              completed: processedMatches,
              total: 0,
              simulatedMatches:
                simulatedCupMatches +
                getPlayedResultsCount() -
                initialPlayedResultCount,
            }),
        }
      );
      ensureNotCancelled();
      publishProgress(
        {
          phase: "Rebuilding League Tables",
          completed: 0,
          total: 0,
          simulatedMatches:
            simulatedCupMatches +
            getPlayedResultsCount() -
            initialPlayedResultCount,
        },
        true
      );
      await rebuildBackgroundLeagueStandingsThroughDate(
        endOfSeasonDate,
        seasonYear,
        backgroundLeagueRosters,
        careerTeam.league,
        careerTeam.country,
        () =>
          rebuildLeagueStandingsFromResults(
            seasonFixtures,
            careerTeam.club_name,
            endOfSeasonDate,
            leagueTeams
          ),
        () => !controller.signal.aborted,
        {
          signal: controller.signal,
          onProgress: (completed, total) =>
            publishProgress({
              phase: "Rebuilding League Tables",
              completed,
              total,
              simulatedMatches:
                simulatedCupMatches +
                getPlayedResultsCount() -
                initialPlayedResultCount,
            }),
        }
      );
      ensureNotCancelled();
      publishProgress(
        {
          phase: "Saving Results",
          completed: 0,
          total: 0,
          simulatedMatches:
            simulatedCupMatches +
            getPlayedResultsCount() -
            initialPlayedResultCount,
        },
        true
      );
    } catch (error) {
      if (controller.signal.aborted) wasCancelled = true;
      else failure = error;
    } finally {
      releasePlayedResultsBatch();
      try {
        persistedEntries = await releaseStorageBatch();
      } catch (error) {
        failure ??= error;
      }

      if (controller.signal.aborted) wasCancelled = true;
      const resultsAdded =
        getPlayedResultsCount() - initialPlayedResultCount;
      runMetrics.simulatedCupMatches = simulatedCupMatches;
      runMetrics.persistedEntries = persistedEntries;
      const resultsRevisionChanged =
        getUserResultsVersion() !== initialResultsVersion;
      const hasPartialResults =
        resultsAdded > 0 || simulatedCupMatches > 0 || persistedEntries > 0;
      if (!failure && !wasCancelled) {
        debugSkipPendingRef.current = true;
        setDebugSkipError(null);
        setDrawRevision((revision) => revision + 1);
        setStandingsRevision((revision) => revision + 1);
        setCurrentDate(endOfSeasonDate);
        setDebugSkipCatchUpRevision((revision) => revision + 1);
        catchUpScheduled = true;
      } else {
        debugSkipPendingRef.current = false;
        if (hasPartialResults || resultsRevisionChanged) {
          setDrawRevision((revision) => revision + 1);
          setStandingsRevision((revision) => revision + 1);
        }
        if (wasCancelled && hasPartialResults) {
          setDebugSkipError(
            "Skip cancelled. Partial match results were saved; run it again to finish the season."
          );
        } else if (failure) {
          console.error("Could not skip to the end of the season.", failure);
          setDebugSkipError(
            failure instanceof Error ? failure.message : String(failure)
          );
        }
      }
      releaseEventBatch();
      if (!catchUpScheduled) {
        debugSkipControllerRef.current = null;
        setDebugSkipInProgress(false);
        setDebugSkipProgress(null);
        logDebugSkipMetrics(
          runMetrics,
          failure ? "failed" : wasCancelled ? "cancelled" : "completed"
        );
        debugSkipRunMetricsRef.current = null;
      } else {
        publishProgress(
          {
            phase: "Finalizing",
            completed: 0,
            total: 0,
            simulatedMatches: simulatedCupMatches + resultsAdded,
          },
          true
        );
      }
    }
  };
  const navItems: { key: HubTab; label: string; path: string }[] = [
    { key: "home", label: t.home, path: "M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1v-9.5z" },
    { key: "notification", label: dict.notifications ?? "Notifications", path: "M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2a2 2 0 01-.6 1.4L4 17h5m6 0v1a3 3 0 11-6 0v-1" },
    { key: "squad", label: t.squad, path: "M16 11a4 4 0 10-8 0 4 4 0 008 0zm-11 9a7 7 0 0114 0H5z" },
    { key: "scouting", label: dict.scouting ?? "Scouting", path: "M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" },
    { key: "academy", label: dict.academy ?? "Academy", path: "M12 14l9-5-9-5-9 5 9 5zm0 0v6m-4-3l4 3 4-3" },
    { key: "transfers", label: t.transfers, path: "M7 7h11l-3-3m3 3l-3 3M17 17H6l3 3m-3-3l3-3" },
    { key: "office", label: dict.office ?? "Office", path: "M3 21h18M5 21V7l7-4 7 4v14M9 21v-4h6v4" },
    { key: "facility", label: dict.facilities, path: "M3 21h18M5 21V9l7-6 7 6v12M9 21v-6h6v6" },
    { key: "profile", label: t.profile, path: "M12 12a4 4 0 100-8 4 4 0 000 8zm-7 8a7 7 0 0114 0H5z" },
  ];

  if (activeTab === "facility") {
    return (
      <Suspense
        fallback={
          <main className="grid h-full w-full place-items-center bg-canvas text-ink">
            <p className="font-semibold">{dict.facilities}...</p>
          </main>
        }
      >
        <FacilityScreen
          clubName={careerTeam.club_name}
          onExit={() => setActiveTab("office")}
        />
      </Suspense>
    );
  }

  return (
    <LaptopResponsive className={`flex h-full w-full flex-col overflow-hidden bg-canvas text-ink md:flex-row ${CAREER_HUB_POLISH}`}>
      <HubNav
        items={navItems}
        active={activeTab}
        actionsDisabled={debugSkipInProgress || !!debugSkipControllerRef.current}
        onSelect={(tab) => {
          if (!debugSkipInProgress && !debugSkipControllerRef.current) {
            setActiveTab(tab);
          }
        }}
        club={{ shortname: careerTeam.shortname, name: careerTeam.club_name, league: careerTeam.league }}
        settingsLabel={t.settings}
        mainMenuLabel={t.mainMenu}
        moreLabel={dict.more ?? "More"}
        onOpenPreferences={onOpenPreferences}
        onExitToMenu={onExitToMenu}
      />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <header className="laptop-compact-topbar grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 border-b border-hairline bg-surface px-4 py-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] lg:px-6">
          <div className="min-w-0">
            <span className="tabular block truncate text-base font-extrabold text-ink">
              {formatDate(currentDate)}
            </span>
            <span className="block truncate text-[11px] text-ink-muted">
              <span className="md:hidden">{careerTeam.shortname} · </span>
              {seasonYear}/{String(seasonYear + 1).slice(-2)} · Week {seasonWeek}
            </span>
          </div>

          <div className="order-last col-span-2 flex min-w-0 items-center gap-2 rounded-xl border border-hairline bg-elevated px-3 py-2 text-xs lg:order-none lg:col-span-1">
            <span className="shrink-0 text-ink-muted">{t.nextFixtureLabel}</span>
            {nextFixture ? (
              <>
                <span className="min-w-0 flex-1 truncate font-bold text-ink">
                  {nextFixture.isHome ? "vs" : "@"} {nextFixture.opponent}
                </span>
                <span className="tabular shrink-0 text-ink-muted">
                  {formatDate(nextFixture.date, false)}
                </span>
              </>
            ) : (
              <span className="font-bold text-ink">—</span>
            )}
          </div>

          <button
            type="button"
            disabled={
              debugSkipInProgress ||
              isActiveCupDrawPage ||
              isActiveEuropeanQualificationDrawPage ||
              isActiveEuropeanLeaguePhaseDrawPage ||
              isActiveContinentalPlayoffDrawPage ||
              isActiveContinentalKnockoutDrawPage ||
              seasonTransitioning ||
              (isEndSeasonAvailable && careerTeams.length === 0)
            }
            onClick={
              isEndSeasonAvailable
                ? handleEndSeason
                : todayCupDraw
                ? handleCupDraw
                : todayEuropeanQualificationDraw
                    ? handleEuropeanQualificationDraw
                : todayEuropeanLeaguePhaseDraw
                  ? handleEuropeanLeaguePhaseDraw
                : todayContinentalPlayoffDraw
                  ? handleContinentalPlayoffDraw
                  : todayContinentalKnockoutDraw
                    ? handleContinentalKnockoutDraw
                : isCompletedCupDrawPage
                    ? () => handleContinue()
                  : isCompletedContinentalPlayoffDrawPage
                      ? () => handleContinue()
                  : isCompletedContinentalKnockoutDrawPage
                      ? () => handleContinue()
                  : isCompletedEuropeanLeaguePhaseDrawPage
                      ? () => handleContinue()
                  : isMatchday
                    ? () => setInMatch(true)
                    : () => handleContinue()
            }
            className={`h-11 cursor-pointer whitespace-nowrap rounded-xl px-4 text-xs font-extrabold uppercase tracking-wide transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright disabled:cursor-not-allowed disabled:opacity-50 sm:px-7 sm:text-sm ${
              isEndSeasonAvailable
                ? "bg-amber-600 text-white hover:bg-amber-500"
                : todayCupDraw
                ? "bg-cyan-600 text-white hover:bg-cyan-500"
                  : todayEuropeanQualificationDraw
                    ? "bg-cyan-600 text-white hover:bg-cyan-500"
                : todayEuropeanLeaguePhaseDraw
                  ? "bg-violet-600 text-white hover:bg-violet-500"
                : todayContinentalPlayoffDraw
                  ? "bg-cyan-600 text-white hover:bg-cyan-500"
                : todayContinentalKnockoutDraw
                  ? "bg-violet-600 text-white hover:bg-violet-500"
                : isMatchday && !isCompletedCupDrawPage
                ? "bg-emerald-600 text-white hover:bg-emerald-500"
                : "bg-accent text-canvas hover:bg-accent-bright"
            }`}
          >
            {isEndSeasonAvailable
              ? dict.endSeasonButton ?? "End Season"
              : todayCupDraw
              ? dict.drawCup ?? "Conduct Draw"
              : todayEuropeanQualificationDraw
                ? dict.drawCup ?? "Conduct Draw"
              : todayEuropeanLeaguePhaseDraw
                ? dict.europeanLeaguePhaseConductDraw ?? "Conduct Draw"
              : todayContinentalPlayoffDraw
                ? dict.drawCup ?? "Conduct Draw"
                : todayContinentalKnockoutDraw
                  ? dict.europeanConductKnockoutDraw ?? "Conduct Draw"
              : isCompletedCupDrawPage
                ? t.continue
                : isCompletedContinentalPlayoffDrawPage
                  ? t.continue
                : isCompletedContinentalKnockoutDrawPage
                  ? t.continue
                : isCompletedEuropeanLeaguePhaseDrawPage
                  ? t.continue
                : isMatchday
                  ? dict.toMatch ?? "To Match"
                  : t.continue}{" "}
            &raquo;
          </button>
        </header>

        {(injuryStateError || staminaStateError || worldPlayersError) && (
          <p
            role="alert"
            className="mx-4 mt-3 rounded-menu border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200"
          >
            {staminaStateError
              ? (t.staminaLoadError ?? "Stamina data could not be loaded.")
              : (t.injuryLoadError ?? "Injury data could not be loaded.")}{" "}
            {injuryStateError ?? staminaStateError ?? worldPlayersError}
          </p>
        )}
        <main
          className={`laptop-compact-page min-h-0 flex-1 p-3 sm:p-4 lg:p-6 ${
            activeTab === "office" &&
            (
              cupDrawTarget ||
              continentalPlayoffDrawTarget ||
              continentalKnockoutDrawTarget
              || europeanLeaguePhaseDrawTarget
            )
              ? "overflow-hidden"
              : "overflow-y-auto"
          }`}
        >
          {/* batasi lebar agar konten tidak melar di monitor besar */}
          <div className={`mx-auto w-full max-w-[1400px] ${activeTab === "office" || activeTab === "home" ? "h-full min-h-0" : ""}`}>
          {seasonTransitionError && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-menu border border-red-500/50 bg-red-950/30 px-4 py-3 text-sm text-red-200">
              <span>{seasonTransitionError}</span>
              <button
                type="button"
                onClick={handleEndSeason}
                className="rounded-menu border border-red-400/60 px-3 py-1.5 font-semibold hover:bg-red-900/40"
              >
                Retry End Season
              </button>
            </div>
          )}
          {seasonTransitioning && (
            <div className="mb-4 rounded-menu border border-accent/50 bg-surface px-4 py-3 text-sm text-ink-muted">
              Completing season and applying promotion/relegation...
            </div>
          )}
          {activeTab === "home" && (
            <HomeTab
              team={careerTeam}
              players={players}
              currentDate={currentDate}
              injuryWorldState={injuryWorldState}
              leagueTeams={currentLeagueTeams}
              nextFixture={nextFixture}
            />
          )}
          {activeTab === "squad" && (
            <SquadTab
              players={players}
              saveId={saveId}
              clubId={careerTeam.id}
              currentDate={currentDate}
              careerStartDate={startDate || "2026-07-01"}
              defaultFormation={manager?.formation}
              clubName={careerTeam.club_name}
              clubCountry={careerTeam.country}
              clubLeague={careerTeam.league}
            />
          )}
          {activeTab === "notification" && (
            <NotificationTab
              currentDate={currentDate}
              transferStore={transferCareerStore.store}
              transferStoreError={transferCareerStore.error}
              updateTransferStore={transferCareerStore.update}
              highFatiguePlayerCount={highFatiguePlayerCount}
              injuryWorldState={injuryWorldState}
              injuryError={injuryStateError}
              staminaWorldState={staminaWorldState}
              staminaError={staminaStateError}
            />
          )}
          {activeTab === "scouting" && <ScoutingTab />}
          {activeTab === "academy" && <AcademyTab />}
          {activeTab === "transfers" && (
            <TransfersTab
              saveId={saveId}
              team={careerTeam}
              clubs={allLeagueTeams}
              players={players}
              currentDate={currentDate}
              careerStartDate={startDate || "2026-07-01"}
              transferStore={transferCareerStore.store}
              transferStoreError={transferCareerStore.error}
              updateTransferStore={transferCareerStore.update}
              clearTransferStoreError={transferCareerStore.clearError}
              injuryWorldState={injuryWorldState}
              staminaWorldState={staminaWorldState}
            />
          )}
          {activeTab === "office" && (
            <OfficeTab
              saveId={saveId}
              careerStartDate={startDate || "2026-07-01"}
              careerTeams={careerTeams}
              allLeagueTeams={allLeagueTeams}
              allLeagueTeamsLoading={europeanTeamRosterLoading}
              allLeagueTeamsError={europeanTeamRosterError}
              careerTeamsLoading={careerTeamsLoading}
              careerTeamsError={careerTeamsError}
              team={careerTeam}
              players={players}
              playersLoading={playersLoading}
              playersError={playersError}
              playerStatsSaveError={playerStatsSaveError}
              highFatiguePlayerCount={highFatiguePlayerCount}
              leagueTeams={currentLeagueTeams}
              backgroundLeagueRosters={backgroundLeagueRosters}
              cupTeamRoster={cupTeamRoster}
              europeanTeamRoster={europeanTeamRoster}
              europeanQualificationEntries={europeanQualificationEntries}
              europeanTeamRosterLoading={europeanTeamRosterLoading}
              europeanTeamRosterError={europeanTeamRosterError}
              seasonFixtures={seasonFixtures}
              worldPlayers={worldPlayerRows}
              isSecondSeason={isSecondSeason}
              seasonYear={seasonYear}
              currentDate={currentDate}
              endOfSeasonDate={endOfSeasonDate}
              onDateChange={setCurrentDate}
              onDebugSkipToEndSeason={handleDebugSkipToEndSeason}
              onCancelDebugSkip={cancelDebugSkip}
              debugSkipInProgress={debugSkipInProgress}
              debugSkipProgress={debugSkipProgress}
              debugSkipError={debugSkipError}
              cupDrawTarget={cupDrawTarget}
              continentalPlayoffDrawTarget={continentalPlayoffDrawTarget}
              continentalKnockoutDrawTarget={continentalKnockoutDrawTarget}
              europeanLeaguePhaseDrawTarget={europeanLeaguePhaseDrawTarget}
              cupScheduleTarget={cupScheduleTarget}
              onOpenCupSchedule={handleOpenCupSchedule}
              onOpenPlayerStats={requestPlayerStatsBackfill}
              onCloseCupDraw={handleCloseCupDraw}
              onCloseContinentalPlayoffDraw={() =>
                setContinentalPlayoffDrawTarget(null)
              }
              onCloseContinentalKnockoutDraw={() =>
                setContinentalKnockoutDrawTarget(null)
              }
              onCloseEuropeanLeaguePhaseDraw={() =>
                setEuropeanLeaguePhaseDrawTarget(null)
              }
            />
          )}
          {activeTab === "profile" && <ProfileTab manager={manager} />}
          </div>
        </main>
      </div>

      {inMatch && todayFixture && (
        <MatchMenuScreen
          saveId={saveId}
          team={careerTeam}
          players={players}
          fixture={todayFixture}
          userFormation={manager?.formation}
          onExit={(result) => {
            let healthContextForAdvance: MatchSimulationHealthContext | undefined;
            if (result && todayFixture) {
              const nextInjuryState = result.injuryWorldState;
              if (nextInjuryState) {
                updateInjuryWorldState(() => nextInjuryState);
              }
              const nextStaminaState = result.staminaWorldState;
              if (nextStaminaState) {
                updateStaminaWorldState(() => nextStaminaState);
              }
              if (nextInjuryState && nextStaminaState) {
                healthContextForAdvance = createMatchHealthContext(
                  nextInjuryState,
                  nextStaminaState
                );
              }
              recordFixtureResult(
                todayFixture.id,
                result.homeScore,
                result.awayScore,
                todayFixture.isHome,
                undefined,
                {
                  comp: todayFixture.comp,
                  homeClub: todayFixture.isHome ? careerTeam.club_name : todayFixture.opponent,
                  awayClub: todayFixture.isHome ? todayFixture.opponent : careerTeam.club_name,
                  date: todayFixture.date,
                  competitionName: todayFixture.compName,
                  headToHeadTrackedClub: careerTeam.club_name,
                  cupId: todayFixture.cupId,
                  cupSeasonYear: todayFixture.cupSeasonYear,
                  cupLeg: todayFixture.cupLeg,
                  continentalCompetition:
                    todayFixture.comp === "continental" && !todayFixture.cupId
                      ? getEuropeanCompetitionId(todayFixture.compName)
                      : undefined,
                  europeanPlayoffTieId: todayFixture.europeanPlayoffTieId,
                  europeanKnockoutTieId: todayFixture.europeanKnockoutTieId,
                  europeanKnockoutRound: todayFixture.europeanKnockoutRound,
                }
              );
              if (result.playerStats.length === 0) {
                const error = new Error(
                  "The completed match did not provide player performance data."
                );
                setPlayerStatsSaveError(error.message);
                console.error("Could not save player match stats.", error);
              } else {
                try {
                  const key = `matchday_player_stats_v1:${saveId}`;
                  const existing = parsePlayerMatchRecords(
                    careerStorage.getItem(key)
                  );
                  const matchSeasonYear = getSeasonStartYear(todayFixture.date);
                  const record = {
                    fixtureId: todayFixture.id,
                    date: todayFixture.date,
                    seasonYear: matchSeasonYear,
                    teamId: careerTeam.id,
                    competition: todayFixture.comp,
                    competitionName: todayFixture.compName,
                    opponent: todayFixture.opponent,
                    isHome: todayFixture.isHome,
                    homeScore: result.homeScore,
                    awayScore: result.awayScore,
                    players: result.playerStats,
                    source: "match_engine" as const,
                  };
                  careerStorage.setItem(
                    key,
                    serializePlayerMatchRecords(
                      upsertPlayerMatchRecord(existing, record)
                    )
                  );
                  setPlayerStatsSaveError(null);
                  window.dispatchEvent(new Event(PLAYER_STATS_UPDATED_EVENT));
                } catch (error) {
                  const message =
                    error instanceof Error
                      ? error.message
                      : "Unknown player stats storage error.";
                  setPlayerStatsSaveError(message);
                  console.error("Could not save player match stats.", error);
                }
              }
              if (todayFixture.comp === "league") {
                simulateOtherMatchesForDate(
                  todayFixture.date,
                  careerTeam.club_name,
                  todayFixture.opponent,
                  todayFixture.leagueTeams,
                  healthContextForAdvance
                );
                if (healthContextForAdvance) {
                  const updatedHealthContext = healthContextForAdvance;
                  updateInjuryWorldState(
                    () => updatedHealthContext.injuryWorldState
                  );
                  updateStaminaWorldState(
                    () => updatedHealthContext.staminaWorldState
                  );
                }
              }
            }
            setInMatch(false);
            handleContinue(healthContextForAdvance);
          }}
        />
      )}
    </LaptopResponsive>
  );
}