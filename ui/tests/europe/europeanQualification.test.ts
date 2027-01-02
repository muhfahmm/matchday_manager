import assert from "node:assert/strict";
import test from "node:test";
import {
  buildEuropeanQualificationEntriesFromRoster,
  applyEuropeanTitleHolderPlaces,
  buildEuropeanQualificationPlayoffDraw,
  calculateEuropeanQualificationEntries,
  deduplicateEuropeanLeaguePhaseRoster,
  deduplicateEuropeanQualificationEntries,
  getEuropeanQualificationRound,
  isEuropeanLeaguePhaseParticipant,
  validateEuropeanLeaguePhaseCapacity,
  validateEuropeanLeaguePhaseRoster,
  getEuropeanAssociationProfile,
  getEuropeanAssociationSlotSummary,
  getEuropeanQualificationFixturesForClub,
  simulateEuropeanQualificationEntries,
  type EuropeanQualificationEntries,
} from "../../src/competitionLogic/europe/europeanSlotsLogic.ts";
import { getEuropeanCompetitionQualification } from "../../src/competitionLogic/europe/europeanSeasonQualification.ts";
import {
  ensureEuropeanLeaguePhaseSchedule,
  getEuropeanLeaguePhaseParticipantCount,
  getEuropeanLeaguePhaseOpponents,
  getEuropeanLeaguePhaseFixtureId,
  getEuropeanLeaguePhaseRoundMatches,
  getEuropeanLeaguePhaseScore,
  getStoredEuropeanLeaguePhaseSchedule,
  saveEuropeanLeaguePhaseSchedule,
} from "../../src/competitionLogic/europe/europeanLeaguePhaseLogic.ts";
import {
  isEuropeanLeaguePhaseComplete,
} from "../../src/competitionLogic/europe/europeanScheduleLogic.ts";
import { getCupDrawSeed } from "../../src/competitionLogic/england/cupDrawSeed.ts";
import { isEuropeanDrawAutoEnabled } from "../../src/menus/4career-hub/office/cup_draw/skipDrawPreferences.ts";
import { simulateDomesticCupBracket } from "../../src/menus/4career-hub/office/cup_draw/domesticCupBracketSimulation.ts";
import {
  loadCareerDate,
  saveCareerDate,
} from "../../src/menus/4career-hub/careerDateStorage.ts";
import {
  createCareerSeasonRecord,
  loadCareerSeasonRecords,
  saveCareerSeasonRecord,
} from "../../src/menus/4career-hub/office/my_career/careerRecords.ts";
import type { FixtureItem } from "../../src/menus/4career-hub/office/fixtures/fixturesData.ts";
import {
  getJobSecurityByClub,
  getManagerApplicationStatus,
  getManagerReputation,
  getMinimumManagerReputation,
  loadManagerMarketState,
  saveManagerMarketState,
} from "../../src/menus/4career-hub/office/manager_market/managerMarketLogic.ts";
import type { TeamOption } from "../../src/menus/2team-picker/TeamPickerScreen.ts";
import {
  getEuropeanQualificationCupId,
  getEuropeanQualificationDrawMatches,
  getEuropeanQualificationDrawCalendarEvents,
  getEuropeanQualificationRoundSchedule,
  isEuropeanQualificationDrawStored,
  isEuropeanQualificationLegDateReached,
  matchesEuropeanQualificationDraw,
} from "../../src/menus/4career-hub/office/fixtures/europeanQualificationSchedule.ts";
import {
  calculateContinentalKnockoutAggregate,
  getContinentalKnockoutAggregateWinner,
} from "../../src/menus/4career-hub/office/standings/continental/continentalKnockoutAggregate.ts";

test("continental aggregate follows actual leg hosts, not team position or draw order", () => {
  const firstLeg = {
    homeClub: "Unseeded FC",
    awayClub: "Seeded FC",
    homeScore: 2,
    awayScore: 0,
    score: "2-0",
  };
  const secondLeg = {
    homeClub: "Seeded FC",
    awayClub: "Unseeded FC",
    homeScore: 1,
    awayScore: 0,
    score: "1-0",
  };

  assert.deepEqual(
    calculateContinentalKnockoutAggregate(
      "Seeded FC",
      "Unseeded FC",
      firstLeg,
      secondLeg
    ),
    { firstTeamGoals: 1, secondTeamGoals: 2 }
  );
  assert.equal(
    getContinentalKnockoutAggregateWinner(
      "Seeded FC",
      "Unseeded FC",
      firstLeg,
      secondLeg
    ),
    "Unseeded FC"
  );
});

test("continental tied aggregate advances the winner of the recorded penalty shootout", () => {
  const firstLeg = {
    homeClub: "Unseeded FC",
    awayClub: "Seeded FC",
    homeScore: 1,
    awayScore: 0,
    score: "1-0",
  };
  const secondLeg = {
    homeClub: "Seeded FC",
    awayClub: "Unseeded FC",
    homeScore: 0,
    awayScore: 1,
    score: "0-1 (4-5p)",
  };

  assert.equal(
    getContinentalKnockoutAggregateWinner(
      "Seeded FC",
      "Unseeded FC",
      firstLeg,
      secondLeg
    ),
    "Unseeded FC"
  );
});

test("UCL skip-draw preference controls every European knockout draw", () => {
  const preferences = new Set(["ucl_playoff"]);

  assert.equal(isEuropeanDrawAutoEnabled("ucl", preferences), true);
  assert.equal(isEuropeanDrawAutoEnabled("uel", preferences), false);
  assert.equal(isEuropeanDrawAutoEnabled("ucl", new Set()), false);
});

test("qualification summary reserves TBA slots until entrants qualify", () => {
  const entries: EuropeanQualificationEntries = {
    ucl: [
      {
        country: "England",
        club: "Direct FC",
        position: 1,
        stage: "league_phase",
        qualificationStatus: "direct",
      },
      {
        country: "Wales",
        club: "Qualifier FC",
        position: 1,
        stage: "qualifying",
      },
    ],
    uel: [],
    uecl: [],
  };
  const summary = getEuropeanCompetitionQualification({
    competition: "ucl",
    entries,
    teamRoster: [],
    seasonYear: 2027,
  });

  assert.deepEqual(summary.directTeams, ["Direct FC"]);
  assert.deepEqual(summary.qualificationTeams, ["Qualifier FC"]);
  assert.deepEqual(summary.participants, ["Direct FC"]);
  assert.equal(summary.pendingPlayoffSlots, 35);
});

test("qualification summary restores four pots after all 36 teams qualify", () => {
  const clubs = Array.from({ length: 36 }, (_, index) => ({
    country: "England",
    club: `Club ${index + 1}`,
    position: index + 1,
    stage: "league_phase" as const,
    qualificationStatus: "direct" as const,
  }));
  const entries: EuropeanQualificationEntries = {
    ucl: clubs,
    uel: [],
    uecl: [],
  };
  const teamRoster = clubs.map((entry, index) => ({
    country: entry.country,
    league: "Premier League",
    club_name: entry.club,
    ovr: 100 - index,
    ucl: true,
  }));
  const summary = getEuropeanCompetitionQualification({
    competition: "ucl",
    entries,
    teamRoster,
    seasonYear: 2027,
  });

  assert.equal(summary.pendingPlayoffSlots, 0);
  assert.equal(summary.pots.length, 4);
  assert.deepEqual(summary.pots.map((pot) => pot.length), [9, 9, 9, 9]);
});
import {
  applyEuropeanCupWinnerZones,
  getDomesticCupNamesForLeague,
  hasSecondDivision,
  getLeagueStandings,
} from "../../src/menus/4career-hub/office/standings/shared/standingsData.ts";

test("career date restores the latest season snapshot for the same save", () => {
  const values = new Map([
    ["matchday_european_qualification:save-a:2026", "{}"],
    ["matchday_european_qualification:save-a:2027", "{}"],
    ["matchday_european_qualification:save-b:2030", "{}"],
  ]);
  const storage = {
    get length() {
      return values.size;
    },
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    key: (index: number) => [...values.keys()][index] ?? null,
  };

  assert.equal(
    loadCareerDate(storage, "save-a", "2026-07-01", 2026),
    "2027-07-01"
  );
  saveCareerDate(storage, "save-a", "2027-11-10");
  assert.equal(
    loadCareerDate(storage, "save-a", "2026-07-01", 2026),
    "2027-11-10"
  );
});

test("career records count played results and preserve completed season history", () => {
  const makeFixture = (
    id: string,
    status: FixtureItem["status"],
    result: FixtureItem["result"],
    comp: FixtureItem["comp"],
    compName: string,
    round: string
  ): FixtureItem => ({
    id,
    date: "2027-05-01",
    time: "15:00",
    comp,
    compName,
    round,
    homeTeam: "Career Club",
    awayTeam: "Opponent",
    isHome: true,
    opponent: "Opponent",
    opponentPos: 1,
    venue: "Stadium",
    status,
    result,
    restDays: 3,
    daysFromNow: 0,
    badges: [],
    weather: "Clear",
  });
  const fixtures = [
    makeFixture("league-win", "played", "W", "league", "League", "Week 1"),
    makeFixture("league-draw", "played", "D", "league", "League", "Week 2"),
    makeFixture("league-loss", "played", "L", "league", "League", "Week 3"),
    makeFixture("cup-semi", "played", "W", "cup", "Domestic Cup", "Semi-final"),
    makeFixture("cup-final", "played", "W", "cup", "Domestic Cup", "Final"),
    makeFixture("future", "upcoming", undefined, "league", "League", "Week 4"),
  ];
  const record = createCareerSeasonRecord({
    seasonYear: 2026,
    clubName: "Career Club",
    country: "England",
    league: "League",
    fixtures,
    leagueChampion: true,
  });
  assert.deepEqual(
    {
      played: record.played,
      won: record.won,
      drawn: record.drawn,
      lost: record.lost,
      trophies: record.trophies,
    },
    {
      played: 5,
      won: 3,
      drawn: 1,
      lost: 1,
      trophies: ["League", "Domestic Cup"],
    }
  );

  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  };
  saveCareerSeasonRecord(storage, "save-a", record);
  saveCareerSeasonRecord(storage, "save-a", { ...record, won: 4 });
  assert.equal(loadCareerSeasonRecords(storage, "save-a").length, 1);
  assert.equal(loadCareerSeasonRecords(storage, "save-a")[0]?.won, 4);
  assert.deepEqual(loadCareerSeasonRecords(storage, "save-b"), []);
});

test("manager market persists per-save actions and advances application status by career date", () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  };
  const state = {
    shortlistedClubIds: ["club-a"],
    shortlistedManagerIds: ["manager-a"],
    approachedManagerIds: ["manager-a"],
    applications: [
      {
        clubId: "club-a",
        clubName: "Club A",
        country: "England",
        league: "Premier League",
        appliedAt: "2027-07-01",
        seasonYear: 2027,
        minimumReputation: 50,
        offerWillBeMade: true,
      },
    ],
    boardMeetingRequestedAt: null,
  };
  saveManagerMarketState(storage, "save-a", state);
  assert.deepEqual(loadManagerMarketState(storage, "save-a"), state);
  assert.deepEqual(
    loadManagerMarketState(storage, "save-b").applications,
    []
  );
  const application = state.applications[0]!;
  assert.equal(
    getManagerApplicationStatus(application, "2027-07-02"),
    "applied"
  );
  assert.equal(
    getManagerApplicationStatus(application, "2027-07-03"),
    "interview"
  );
  assert.equal(
    getManagerApplicationStatus(application, "2027-07-08"),
    "offer"
  );
  assert.equal(getMinimumManagerReputation(1), 90);
  assert.equal(getMinimumManagerReputation(4), 51);
  assert.equal(
    getManagerReputation(
      [],
      {
        seasonYear: 2027,
        clubName: "Club A",
        country: "England",
        league: "Premier League",
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        competitions: [],
        trophies: [],
      },
      50
    ),
    25
  );
});

test("manager market marks bottom-table clubs as vacant only after season progress", () => {
  const clubs = ["Club A", "Club B", "Club C", "Club D"].map(
    (clubName): TeamOption => ({
      id: clubName,
      country: "England",
      league: "Premier League",
      tier: 1,
      club_name: clubName,
      shortname: clubName,
      ovr: 60,
      transfer_budget: 1_000_000,
      stadium_name: "Ground",
      kit_home_style: "home",
      kit_away_style: "away",
      ucl: false,
      uel: false,
      uecl: false,
    })
  );
  const security = getJobSecurityByClub(clubs, [], (clubNames) =>
    clubNames.map((club, index) => ({
      club,
      pos: index + 1,
      played: 10,
    }))
  );
  const bottomClub = security.get(
    "club:club d"
  );
  assert.equal(bottomClub?.isVacant, true);
  assert.equal(bottomClub?.position, 4);

  const noProgress = getJobSecurityByClub(
    clubs,
    [],
    (clubNames) =>
      clubNames.map((club, index) => ({
        club,
        pos: index + 1,
        played: 0,
      }))
  );
  assert.equal(
    noProgress.get("club:club d")?.isVacant,
    false
  );
});

test("association profiles use the configured three-competition slot totals", () => {
  const expected = [
    ["England", 4, 2, 2],
    ["Spain", 4, 2, 1],
    ["Italy", 4, 2, 1],
    ["Germany", 4, 2, 1],
    ["France", 4, 2, 1],
    ["Netherlands", 3, 2, 1],
    ["Portugal", 2, 2, 1],
    ["Belgium", 2, 2, 1],
    ["Turkey", 2, 2, 1],
    ["Czechia", 2, 2, 1],
    ["Austria", 2, 2, 1],
    ["Scotland", 2, 2, 1],
    ["Switzerland", 2, 2, 1],
    ["Norway", 2, 2, 1],
    ["Denmark", 2, 2, 1],
    ["Greece", 2, 2, 1],
    ["Israel", 2, 2, 1],
  ];
  for (const [country, ucl, uel, uecl] of expected) {
    const profile = getEuropeanAssociationProfile(country as string);
    assert.ok(profile, `Missing profile for ${country}`);
    assert.equal(profile.uclSlots, ucl);
    assert.equal(profile.uelLeagueSlots, uel);
    assert.equal(profile.ueclLeagueSlots, uecl);
  }

  for (const country of [
    "Poland", "Croatia", "Serbia", "Hungary", "Sweden", "Romania",
    "Azerbaijan", "Slovakia", "Slovenia", "Bulgaria", "Cyprus",
    "Finland", "Kazakhstan", "Ukraine",
  ]) {
    const profile = getEuropeanAssociationProfile(country);
    assert.ok(profile, `Missing profile for ${country}`);
    assert.equal(profile.uclSlots, 1);
    assert.equal(profile.uelLeagueSlots, 1);
    assert.equal(profile.ueclLeagueSlots, 2);
  }

  for (const country of [
    "Andorra", "Armenia", "Bosnia and Herzegovina", "Georgia",
    "Latvia", "Lithuania",
  ]) {
    const profile = getEuropeanAssociationProfile(country);
    assert.ok(profile, `Missing profile for ${country}`);
    assert.equal(profile.uclSlots, 1);
    assert.equal(profile.uelLeagueSlots, 0);
    assert.equal(profile.ueclLeagueSlots, 3);
  }

  for (const country of [
    "Belarus", "Estonia", "Faroe Islands", "Iceland", "Kosovo",
    "Luxembourg", "Malta", "Moldova", "Montenegro", "North Macedonia",
    "Northern Ireland", "Republic of Ireland", "San Marino", "Wales",
  ]) {
    const profile = getEuropeanAssociationProfile(country);
    assert.ok(profile, `Missing profile for ${country}`);
    assert.equal(profile.tier, 5);
    assert.equal(profile.uclSlots, 1);
    assert.equal(profile.uclDirectSlots, 0);
    assert.equal(profile.uelLeagueSlots, 1);
    assert.equal(profile.uelDirectSlots, 0);
    assert.equal(profile.ueclLeagueSlots, 2);
    assert.equal(profile.ueclStage, "qualifying");
  }

  const albania = getEuropeanAssociationProfile("Albania");
  assert.ok(albania);
  assert.equal(albania.uclSlots, 1);
  assert.equal(albania.uelLeagueSlots, 1);
  assert.equal(albania.ueclLeagueSlots, 2);

  const gibraltar = getEuropeanAssociationProfile("Gibraltar");
  assert.ok(gibraltar);
  assert.equal(gibraltar.uclSlots, 1);
  assert.equal(gibraltar.uelLeagueSlots, 0);
  assert.equal(gibraltar.ueclLeagueSlots, 2);
});

test("53 associations produce 240 qualification entries and 36 League Phase teams per competition", () => {
  const slotSummary = getEuropeanAssociationSlotSummary();
  assert.deepEqual(slotSummary, [
    { tier: 1, countryCount: 8, ucl: 27, uel: 16, uecl: 9, total: 52 },
    { tier: 2, countryCount: 9, ucl: 18, uel: 18, uecl: 9, total: 45 },
    { tier: 3, countryCount: 14, ucl: 14, uel: 14, uecl: 28, total: 56 },
    { tier: 4, countryCount: 8, ucl: 8, uel: 1, uecl: 22, total: 31 },
    { tier: 5, countryCount: 14, ucl: 14, uel: 14, uecl: 28, total: 56 },
  ]);
  assert.equal(
    slotSummary.reduce((total, tier) => total + tier.countryCount, 0),
    53
  );
  assert.equal(slotSummary.reduce((total, tier) => total + tier.total, 0), 240);
  assert.deepEqual(
    ["ucl", "uel", "uecl"].map((competition) =>
      slotSummary.reduce(
        (total, tier) => total + tier[competition as "ucl" | "uel" | "uecl"],
        0
      )
    ),
    [81, 63, 96]
  );

  const countries = [
    "England", "Spain", "Italy", "Germany", "France", "Netherlands",
    "Portugal", "Belgium", "Turkey", "Czechia", "Austria", "Scotland",
    "Switzerland", "Norway", "Denmark", "Greece", "Israel", "Poland",
    "Croatia", "Serbia", "Hungary", "Sweden", "Romania", "Azerbaijan",
    "Slovakia", "Slovenia", "Bulgaria", "Cyprus", "Finland", "Kazakhstan",
    "Ukraine", "Albania", "Andorra", "Armenia", "Bosnia and Herzegovina",
    "Georgia", "Latvia", "Lithuania", "Gibraltar",
    "Belarus", "Estonia", "Faroe Islands", "Iceland", "Kosovo",
    "Luxembourg", "Malta", "Moldova", "Montenegro", "North Macedonia",
    "Northern Ireland", "Republic of Ireland", "San Marino", "Wales",
  ];
  const entries = buildEuropeanQualificationEntriesFromRoster(
    countries.flatMap((country) =>
      Array.from({ length: 10 }, (_, index) => ({
        country,
        league: `${country} top division`,
        club_name: `${country} Club ${index + 1}`,
        ovr: 100 - index,
        tier: 1,
      }))
    )
  );
  assert.equal(entries.ucl.length, 81);
  assert.equal(entries.uel.length, 63);
  assert.equal(entries.uecl.length, 96);

  const simulation = simulateEuropeanQualificationEntries(entries, 2027);
  for (const competition of ["ucl", "uel", "uecl"] as const) {
    const qualified = simulation.entries[competition].filter(
      (entry) =>
        entry.qualificationStatus === "direct" ||
        entry.qualificationStatus === "qualified"
    );
    const eliminated = simulation.entries[competition].filter(
      (entry) => entry.qualificationStatus === "eliminated"
    );
    const matches = simulation.matches.filter(
      (match) => match.competition === competition
    );
    assert.equal(qualified.length, 36);
    assert.equal(matches.length, eliminated.length);
  }
  assert.equal(
    simulation.matches.filter((match) => match.competition === "ucl").length,
    45
  );
  assert.equal(
    simulation.matches.filter((match) => match.competition === "uel").length,
    27
  );
  assert.equal(
    simulation.matches.filter((match) => match.competition === "uecl").length,
    60
  );
  assert.equal(simulation.matches.length, 132);

  const matchesById = new Map(
    simulation.matches.map((match) => [match.id, match])
  );
  const byesById = new Map(
    Object.values(simulation.entries)
      .flat()
      .flatMap((entry) =>
        (entry.qualificationByes ?? []).map((bye) => [
          bye.id,
          { club: entry.club, round: bye.round },
        ] as const)
      )
  );
  for (const competition of ["ucl", "uel", "uecl"] as const) {
    const competitionEntries = simulation.entries[competition];
    const entryByClub = new Map(
      competitionEntries.map((entry) => [entry.club, entry])
    );
    const competitionMatches = simulation.matches.filter(
      (match) => match.competition === competition
    );
    for (const match of competitionMatches) {
      assert.ok(match.path);
      assert.notEqual(
        entryByClub.get(match.home)?.country,
        entryByClub.get(match.away)?.country
      );
      for (const [club, sourceId] of [
        [match.home, match.homeFromMatchId],
        [match.away, match.awayFromMatchId],
      ] as const) {
        if (!sourceId) continue;
        const previousMatch = matchesById.get(sourceId);
        if (previousMatch) {
          assert.ok(previousMatch.round < match.round);
          assert.equal(previousMatch.winner, club);
        } else {
          const previousBye = byesById.get(sourceId);
          assert.ok(previousBye);
          assert.equal(previousBye.club, club);
          assert.ok(previousBye.round < match.round);
        }
      }
    }
    for (let round = 1; round <= 4; round += 1) {
      const clubsInRound = competitionMatches
        .filter((match) => match.round === round)
        .flatMap((match) => [match.home, match.away]);
      assert.equal(new Set(clubsInRound).size, clubsInRound.length);
    }
  }

  const uclQualifiers = simulation.entries.ucl.filter(
    (entry) => entry.qualificationStatus === "qualified"
  );
  assert.equal(
    uclQualifiers.filter((entry) => entry.qualificationPath === "champions")
      .length,
    8
  );
  assert.equal(
    uclQualifiers.filter((entry) => entry.qualificationPath === "league").length,
    3
  );
  assert.equal(
    simulation.entries.ucl.some(
      (entry) =>
        entry.qualifyingRound !== undefined &&
        entry.qualifyingRound !== entry.qualificationEntryRound
    ),
    false
  );
  const qualificationDraws = getEuropeanQualificationDrawCalendarEvents(
    simulation.entries,
    "Andorra Club 1",
    2027,
    true
  );
  const uclDrawMatches = qualificationDraws.find(
    (event) => event.cupName === "UEFA Champions League Qualification"
  )?.drawMatches;
  assert.ok(uclDrawMatches);
  assert.ok(uclDrawMatches.some((match) => match.path === "champions"));
  assert.ok(uclDrawMatches.some((match) => match.path === "league"));
  assert.ok(uclDrawMatches.some((match) => match.isBye));

  const withTitleHolders = applyEuropeanTitleHolderPlaces(entries, [
    { competition: "ucl", country: "England", club: "England Club 10" },
    { competition: "ucl", country: "Spain", club: "Spain Club 10" },
    { competition: "uel", country: "Italy", club: "Italy Club 10" },
  ]);
  const titleHolderSimulation = simulateEuropeanQualificationEntries(
    withTitleHolders,
    2028
  );
  for (const competition of ["ucl", "uel", "uecl"] as const) {
    assert.equal(
      titleHolderSimulation.entries[competition].filter(
        (entry) =>
          entry.qualificationStatus === "direct" ||
          entry.qualificationStatus === "qualified"
      ).length,
      36
    );
  }
  assert.equal(
    titleHolderSimulation.entries.ucl.find(
      (entry) => entry.club === "England Club 10"
    )?.qualificationStatus,
    "direct"
  );
  assert.equal(
    titleHolderSimulation.entries.ucl.find(
      (entry) => entry.club === "Spain Club 10"
    )?.qualificationStatus,
    "direct"
  );
  assert.equal(
    titleHolderSimulation.entries.uel.find(
      (entry) => entry.club === "Italy Club 10"
    )?.qualificationStatus,
    "direct"
  );
});

test("qualification simulation is deterministic and records results for both clubs", () => {
  const entries: EuropeanQualificationEntries = {
    ucl: Array.from({ length: 3 }, (_, index) => ({
      country: index === 2 ? "Greece" : "Denmark",
      club: `Club ${index + 1}`,
      position: index + 1,
      stage: index === 0 ? "league_phase" : "qualifying",
    })),
    uel: Array.from({ length: 2 }, (_, index) => ({
      country: "Denmark",
      club: `UEL Club ${index + 1}`,
      position: index + 1,
      stage: "league_phase" as const,
    })),
    uecl: Array.from({ length: 2 }, (_, index) => ({
      country: "Denmark",
      club: `UECL Club ${index + 1}`,
      position: index + 1,
      stage: "league_phase" as const,
    })),
  };
  const first = simulateEuropeanQualificationEntries(entries, 2027, 2);
  const second = simulateEuropeanQualificationEntries(entries, 2027, 2);

  assert.deepEqual(first, second);
  assert.equal(first.matches.length, 1);
  const match = first.matches[0];
  assert.ok(match);
  assert.ok(match.winner === match.home || match.winner === match.away);
  assert.match(match.firstLegScore, /^\d+-\d+$/);
  assert.match(match.secondLegScore, /^\d+-\d+$/);
  assert.equal(
    match.homeScore,
    Number(match.firstLegScore.split("-")[0]) +
      Number(match.secondLegScore.split("-")[0])
  );
  assert.equal(
    match.awayScore,
    Number(match.firstLegScore.split("-")[1]) +
      Number(match.secondLegScore.split("-")[1])
  );
  assert.equal(
    first.entries.ucl.find((entry) => entry.club === match.home)
      ?.qualificationResults?.[0].result,
    match.winner === match.home ? "W" : "L"
  );
  assert.equal(
    first.entries.ucl.find((entry) => entry.club === match.home)
      ?.qualificationResults?.[0].isHome,
    true
  );
  assert.equal(
    first.entries.ucl.find((entry) => entry.club === match.away)
      ?.qualificationResults?.[0].result,
    match.winner === match.away ? "W" : "L"
  );
  assert.equal(
    first.entries.ucl.find((entry) => entry.club === match.away)
      ?.qualificationResults?.[0].isHome,
    false
  );
});

test("qualification schedule matches the user's competition and preserves draw orientation", () => {
  const entries: EuropeanQualificationEntries = {
    ucl: [
      {
        country: "Albania",
        club: "Vora",
        position: 1,
        stage: "qualifying",
        qualifyingRound: 1,
        qualificationResults: [
          {
            round: 1,
            opponent: "Ajax",
            score: "2-1",
            result: "W",
            isHome: false,
          },
          {
            round: 2,
            opponent: "Club Brugge",
            score: "1-1 (4-3p)",
            result: "W",
            isHome: false,
          },
        ],
      },
    ],
    uel: [
      {
        country: "Albania",
        club: "Other Club",
        position: 2,
        stage: "qualifying",
        qualifyingRound: 1,
        qualificationResults: [
          {
            round: 1,
            opponent: "Another Club",
            score: "1-0",
            result: "W",
            isHome: true,
          },
        ],
      },
    ],
    uecl: [],
  };
  const qualificationFixtures = getEuropeanQualificationFixturesForClub(
    entries,
    "Vora"
  );

  assert.equal(qualificationFixtures.length, 4);
  assert.equal(qualificationFixtures[0]?.competition, "ucl");
  assert.equal(qualificationFixtures[0]?.leg, 1);
  assert.equal(qualificationFixtures[1]?.leg, 2);
  assert.equal(qualificationFixtures[0]?.home, "Ajax");
  assert.equal(qualificationFixtures[0]?.away, "Vora");
  assert.equal(qualificationFixtures[0]?.isHome, false);
  assert.equal(qualificationFixtures[0]?.homeScore, 0);
  assert.equal(qualificationFixtures[0]?.awayScore, 1);
  assert.equal(qualificationFixtures[1]?.home, "Vora");
  assert.equal(qualificationFixtures[1]?.away, "Ajax");
  assert.equal(qualificationFixtures[1]?.homeScore, 1);
  assert.equal(qualificationFixtures[1]?.awayScore, 1);
  assert.deepEqual(qualificationFixtures[3]?.penalties, {
    home: 4,
    away: 3,
  });
});

test("European qualification uses the published 2027 draw and two-leg dates", () => {
  const expected = [
    ["2027-06-15", ["2027-07-06", "2027-07-07"], ["2027-07-13", "2027-07-14"]],
    ["2027-06-16", ["2027-07-20", "2027-07-21"], ["2027-07-27", "2027-07-28"]],
    ["2027-07-19", ["2027-08-03", "2027-08-04"], ["2027-08-10", "2027-08-10"]],
    ["2027-08-02", ["2027-08-17", "2027-08-18"], ["2027-08-24", "2027-08-25"]],
  ] as const;

  expected.forEach(([drawDate, firstLegDates, secondLegDates], index) => {
    firstLegDates.forEach((firstLegDate, matchIndex) => {
      assert.deepEqual(
        getEuropeanQualificationRoundSchedule(index + 1, matchIndex, 2027),
        {
          drawDate,
          firstLegDate,
          secondLegDate: secondLegDates[matchIndex],
        }
      );
    });
  });

  assert.equal(
    isEuropeanQualificationLegDateReached(1, 0, 2027, "2027-07-05", 1),
    false
  );
  assert.equal(
    isEuropeanQualificationLegDateReached(1, 0, 2027, "2027-07-06", 1),
    false
  );
  assert.equal(
    isEuropeanQualificationLegDateReached(1, 0, 2027, "2027-07-07", 1),
    true
  );
  assert.equal(
    isEuropeanQualificationLegDateReached(1, 0, 2027, "2027-07-13", 2),
    false
  );
  assert.equal(
    isEuropeanQualificationLegDateReached(1, 0, 2027, "2027-07-14", 2),
    true
  );
  const shiftedAfterLateDraw = getEuropeanQualificationRoundSchedule(
    1,
    0,
    2027,
    "2027-07-19"
  );
  assert.deepEqual(shiftedAfterLateDraw, {
    drawDate: "2027-07-19",
    firstLegDate: "2027-07-22",
    secondLegDate: "2027-07-29",
  });
  assert.deepEqual(
    getEuropeanQualificationRoundSchedule(2, 0, 2027, "2027-07-19"),
    {
      drawDate: "2027-07-19",
      firstLegDate: "2027-08-02",
      secondLegDate: "2027-08-09",
    }
  );
});

test("qualification draw completion only accepts the saved precomputed pairings", () => {
  const precomputed = [
    {
      id: "ucl-q1-0",
      roundNumber: 1,
      matchIndex: 0,
      home: "North FC",
      away: "South FC",
      path: "champions" as const,
      homeFromMatchId: "ucl-q0-1",
      winner: "North FC",
    },
  ];
  const stored = [
    {
      ...precomputed[0],
    },
  ];

  assert.equal(matchesEuropeanQualificationDraw(stored, precomputed), true);
  assert.equal(matchesEuropeanQualificationDraw([], precomputed), false);
  assert.equal(
    matchesEuropeanQualificationDraw(
      [{ ...stored[0], away: "Different FC" }],
      precomputed
    ),
    false
  );
  assert.equal(
    matchesEuropeanQualificationDraw(
      [{ ...stored[0], path: "league" }],
      precomputed
    ),
    false
  );
  assert.equal(
    matchesEuropeanQualificationDraw(
      [{ ...stored[0], homeFromMatchId: undefined }],
      precomputed
    ),
    false
  );
});

test("qualification draws create separate scoreless pairings for all competitions", () => {
  const makeEntries = (prefix: string): EuropeanQualificationEntries["ucl"] => [
    {
      country: `${prefix} Country A`,
      club: `${prefix} Club A`,
      position: 1,
      stage: "qualifying",
      qualificationResults: [
        {
          round: 1,
          matchIndex: 0,
          opponent: `${prefix} Club B`,
          score: "2-1",
          result: "W",
          isHome: true,
        },
      ],
    },
    {
      country: `${prefix} Country B`,
      club: `${prefix} Club B`,
      position: 1,
      stage: "qualifying",
      qualificationResults: [
        {
          round: 1,
          matchIndex: 0,
          opponent: `${prefix} Club A`,
          score: "1-2",
          result: "L",
          isHome: false,
        },
      ],
    },
  ];
  const entries: EuropeanQualificationEntries = {
    ucl: makeEntries("UCL"),
    uel: makeEntries("UEL"),
    uecl: makeEntries("UECL"),
  };

  const competitionIds = ["ucl", "uel", "uecl"] as const;
  const cupIds = competitionIds.map(getEuropeanQualificationCupId);
  assert.equal(new Set(cupIds).size, competitionIds.length);
  for (const competition of competitionIds) {
    const matches = getEuropeanQualificationDrawMatches(
      entries,
      competition,
      2027
    );
    assert.equal(matches.length, 1);
    assert.equal(matches[0]?.home, `${competition.toUpperCase()} Club A`);
    assert.equal(matches[0]?.away, `${competition.toUpperCase()} Club B`);
    assert.equal(matches[0]?.score, undefined);
    assert.equal(matches[0]?.winner, undefined);
    assert.match(matches[0]?.id ?? "", new RegExp(`${competition}-qualification`));
  }
});

test("qualification draws only appear for the user's qualifying competition", () => {
  const entries: EuropeanQualificationEntries = {
    ucl: [
      {
        country: "Albania",
        club: "Vora",
        position: 1,
        stage: "league_phase",
      },
      {
        country: "Albania",
        club: "Team E",
        position: 6,
        stage: "qualifying",
        qualificationResults: [
          {
            round: 1,
            matchIndex: 0,
            opponent: "Team F",
            score: "1-0",
            result: "W",
            isHome: true,
          },
        ],
      },
      {
        country: "Albania",
        club: "Team F",
        position: 7,
        stage: "qualifying",
        qualificationResults: [
          {
            round: 1,
            matchIndex: 0,
            opponent: "Team E",
            score: "0-1",
            result: "L",
            isHome: false,
          },
        ],
      },
      {
        country: "Albania",
        club: "Team A",
        position: 2,
        stage: "qualifying",
        qualificationResults: [
          {
            round: 4,
            matchIndex: 0,
            opponent: "Team B",
            score: "2-1",
            result: "W",
            isHome: true,
          },
        ],
      },
      {
        country: "Albania",
        club: "Team B",
        position: 3,
        stage: "qualifying",
        qualificationResults: [
          {
            round: 4,
            matchIndex: 0,
            opponent: "Team A",
            score: "1-2",
            result: "L",
            isHome: false,
          },
        ],
      },
      {
        country: "Albania",
        club: "Team C",
        position: 4,
        stage: "qualifying",
        qualificationResults: [
          {
            round: 4,
            matchIndex: 1,
            opponent: "Team D",
            score: "3-0",
            result: "W",
            isHome: true,
          },
        ],
      },
      {
        country: "Albania",
        club: "Team D",
        position: 5,
        stage: "qualifying",
        qualificationResults: [
          {
            round: 4,
            matchIndex: 1,
            opponent: "Team C",
            score: "0-3",
            result: "L",
            isHome: false,
          },
        ],
      },
    ],
    uel: [],
    uecl: [],
  };
  const events = getEuropeanQualificationDrawCalendarEvents(
    entries,
    "Team E",
    2027,
    true
  );

  assert.deepEqual(
    getEuropeanQualificationDrawCalendarEvents(entries, "Vora", 2026, false),
    []
  );
  assert.equal(
    getEuropeanQualificationDrawCalendarEvents(
      entries,
      "Vora",
      2027,
      true
    ).length,
    4,
    "a direct League Phase entrant should still see draws for their competition"
  );
  assert.equal(events.length, 4);
  assert.equal(events[0]?.date, "2027-06-15");
  assert.equal(events[0]?.roundName, "First Qualifying Round");
  assert.equal(events[0]?.drawSummary, "1 ties");
  assert.equal(events[0]?.drawDetails, undefined);
  assert.equal(events[1]?.date, "2027-06-16");
  assert.equal(events[2]?.date, "2027-07-19");
  assert.equal(events[3]?.date, "2027-08-02");
  assert.equal(events[3]?.roundName, "Play-off Round");
  assert.equal(events[3]?.drawSummary, "2 ties");
  assert.equal(events[3]?.drawDetails, undefined);
  assert.deepEqual(
    events[0]?.drawMatches.map((match) => match.roundNumber),
    [1, 4, 4]
  );
  assert.ok(
    events.every((event) => event.drawMatches.length === 3),
    "each scheduled date should open the full rounds 1-4 draw"
  );
  assert.ok(
    events.every((event) =>
      event.drawMatches.every(
        (match) =>
          !match.score &&
          !match.firstLegScore &&
          !match.secondLegScore &&
          (!match.isBye || match.winner === match.home)
      )
    ),
    "the draw reveals pairings, not simulated match results"
  );
  assert.ok(events.every((event) => event.scheduleOnly));
  assert.deepEqual(
    (["ucl", "uel", "uecl"] as const).map(getEuropeanQualificationCupId),
    ["ucl_qualifying", "uel_qualifying", "uecl_qualifying"]
  );
  const expectedDraw = getEuropeanQualificationDrawMatches(
    entries,
    "ucl",
    2027
  );
  assert.equal(expectedDraw.length, 3);
  assert.equal(isEuropeanQualificationDrawStored(entries, "ucl", 2027, []), false);
  assert.equal(
    isEuropeanQualificationDrawStored(entries, "ucl", 2027, expectedDraw),
    true
  );
});

test("single-division standings distinguish direct UCL places from qualifying", () => {
  const standings = getLeagueStandings(
    ["Club A", "Club B", "Club C", "Club D"],
    "Eredivisie",
    undefined,
    true,
    true,
    "Netherlands"
  );

  assert.equal(standings[0].zone, "ucl");
  assert.equal(standings[1].zone, "ucl");
  assert.equal(standings[2].zone, "ucl_qualifying");
});

test("standings use the selected country's domestic cup instead of the career country's cups", () => {
  const cupNames = getDomesticCupNamesForLeague(
    [
      {
        country: "Albania",
        league: "Kategoria Superiore",
        cup_competitions: "Albanian Cup",
      },
      {
        country: "England",
        league: "Premier League",
        cup_competitions: "FA Cup | Carabao Cup",
      },
    ],
    "Albania",
    "Kategoria Superiore",
    "FA Cup | Carabao Cup"
  );

  assert.deepEqual(cupNames, ["Albanian Cup"]);
});

test("domestic cup leg format is based on whether the country has a second division", () => {
  assert.equal(
    hasSecondDivision(
      [
        { country: "Albania", tier: 1 },
        { country: "England", tier: 2 },
      ],
      "Albania"
    ),
    false
  );
  assert.equal(
    hasSecondDivision(
      [
        { country: "Albania", tier: 1 },
        { country: "Albania", tier: 2 },
      ],
      "Albania"
    ),
    true
  );
});

test("lower-ranked associations keep separate UCL, UEL, and UECL qualification zones", () => {
  const teams = ["Club A", "Club B", "Club C", "Club D", "Club E"];
  for (const country of ["Ukraine", "Faroe Islands", "Belarus"]) {
    const standings = getLeagueStandings(
      teams,
      `${country} League`,
      undefined,
      true,
      true,
      country
    );
    assert.deepEqual(
      standings.slice(0, 4).map((row) => row.zone),
      ["ucl_qualifying", "uel_qualifying", "uecl_qualifying", "uecl_qualifying"],
      `${country} should show each competition's qualifying places`
    );
  }
});

test("EFL Cup winner enters the UECL play-off route", () => {
  const leagueRows = Array.from({ length: 20 }, (_, index) => ({
    club: `England Club ${index + 1}`,
    pos: index + 1,
  }));
  const entries = calculateEuropeanQualificationEntries(
    "England",
    leagueRows,
    1,
    { leagueCupWinner: "EFL Cup Winner" }
  );

  const winnerEntry = entries.uecl.find(
    (entry) => entry.club === "EFL Cup Winner"
  );
  assert.ok(winnerEntry);
  assert.equal(winnerEntry.stage, "playoff");
  assert.equal(winnerEntry.position, 21);
  assert.ok(
    !entries.uel.some((entry) => entry.club === "EFL Cup Winner")
  );
});

test("Ukraine and Belarus domestic cup winners enter the UEL route", () => {
  const leagueRows = Array.from({ length: 10 }, (_, index) => ({
    club: `Club ${index + 1}`,
    pos: index + 1,
  }));

  for (const country of ["Ukraine", "Belarus"]) {
    const cupWinner = `${country} Cup Winner`;
    const entries = calculateEuropeanQualificationEntries(
      country,
      leagueRows,
      1,
      { domesticCupWinner: cupWinner }
    );

    assert.ok(entries.uel.some((entry) => entry.club === cupWinner));
    assert.ok(!entries.uecl.some((entry) => entry.club === cupWinner));
  }
});

test("EFL Cup place rolls down when its winner already qualified from the league", () => {
  const leagueRows = Array.from({ length: 20 }, (_, index) => ({
    club: index === 5 ? "Newcastle United" : `England Club ${index + 1}`,
    pos: index + 1,
  }));
  const entries = calculateEuropeanQualificationEntries(
    "England",
    leagueRows,
    1,
    { leagueCupWinner: "Newcastle United" }
  );

  assert.equal(
    entries.uel.filter((entry) => entry.club === "Newcastle United").length,
    1
  );
  assert.equal(
    entries.uecl.filter((entry) => entry.club === "Newcastle United").length,
    0
  );
  assert.ok(entries.uecl.some((entry) => entry.club === "England Club 9"));
});

test("cup qualification colors only the winner or the vacated-place replacement", () => {
  const standings = Array.from({ length: 20 }, (_, index) => ({
    pos: index + 1,
    club: index === 9 ? "Newcastle United" : `England Club ${index + 1}`,
    played: 38,
    won: 0,
    drawn: 0,
    lost: 0,
    gf: 0,
    ga: 0,
    gd: 0,
    pts: 0,
    zone:
      index < 4
        ? ("ucl" as const)
        : index === 4
          ? ("uel" as const)
          : index === 5
            ? ("uecl" as const)
            : undefined,
  }));

  const winnerOutsideLeaguePlaces = applyEuropeanCupWinnerZones(standings, [
    { club: "Newcastle United", competition: "uecl" },
  ]);
  assert.equal(winnerOutsideLeaguePlaces[9].zone, "uecl");
  assert.equal(winnerOutsideLeaguePlaces[6].zone, undefined);

  const leagueQualifiedWinner = applyEuropeanCupWinnerZones(
    standings.map((row, index) =>
      index === 5 ? { ...row, club: "Newcastle United" } : row
    ),
    [{ club: "Newcastle United", competition: "uecl" }]
  );
  assert.equal(leagueQualifiedWinner[5].zone, "uecl");
  assert.equal(leagueQualifiedWinner[6].zone, "uecl");
  assert.equal(
    leagueQualifiedWinner.filter((row) => row.zone === "uecl").length,
    2
  );
});

test("knockout qualification waits for all 36 clubs to finish eight matchdays", () => {
  assert.equal(isEuropeanLeaguePhaseComplete([]), false);
  assert.equal(
    isEuropeanLeaguePhaseComplete(
      Array.from({ length: 36 }, () => ({ played: 7 }))
    ),
    false
  );
  assert.equal(
    isEuropeanLeaguePhaseComplete(
      Array.from({ length: 36 }, () => ({ played: 8 }))
    ),
    true
  );
});

test("initial grid includes unflagged qualifying and playoff entrants", () => {
  const entries = buildEuropeanQualificationEntriesFromRoster([
    {
      country: "Denmark",
      league: "Danish Superliga",
      club_name: "Club A",
      ovr: 80,
      tier: 1,
    },
    {
      country: "Denmark",
      league: "Danish Superliga",
      club_name: "Club B",
      ovr: 90,
      tier: 1,
    },
    {
      country: "Denmark",
      league: "Danish Superliga",
      club_name: "Club C",
      ovr: 70,
      tier: 1,
    },
    {
      country: "Denmark",
      league: "Danish Superliga",
      club_name: "Club D",
      ovr: 60,
      tier: 1,
    },
    {
      country: "Denmark",
      league: "Danish Superliga",
      club_name: "Club E",
      ovr: 50,
      tier: 1,
    },
  ]);

  assert.equal(entries.ucl.length, 2);
  assert.equal(entries.ucl[0].club, "Club B");
  assert.equal(entries.ucl[0].stage, "playoff");
  assert.equal(entries.ucl[1].club, "Club A");
  assert.equal(entries.ucl[1].stage, "qualifying");
  assert.ok(entries.uel.some((entry) => entry.stage === "qualifying"));
  assert.ok(entries.uecl.some((entry) => entry.stage === "qualifying"));
});

test("clubs without a saved European place are not League Phase participants", () => {
  assert.equal(
    isEuropeanLeaguePhaseParticipant("ucl", "Man City", []),
    false
  );
  assert.equal(
    isEuropeanLeaguePhaseParticipant("ucl", "Man City", [
      {
        club_name: "Man City",
        country: "England",
        league: "Premier League",
        ovr: 90,
        uel: true,
      },
    ]),
    false
  );
  assert.equal(
    isEuropeanLeaguePhaseParticipant("ucl", "Man City", [
      {
        club_name: "Man City",
        country: "England",
        league: "Premier League",
        ovr: 90,
        ucl: true,
      },
    ]),
    true
  );
});

test("duplicate club assignments keep only their highest-priority competition", () => {
  const roster = deduplicateEuropeanLeaguePhaseRoster([
    { club_name: "Shared Club", uel: true, uecl: true },
    { club_name: "Shared Club", ucl: true },
    { club_name: "Another Club", uel: true, uecl: true },
  ]);

  assert.deepEqual(
    roster.map(({ ucl, uel, uecl }) => [ucl, uel, uecl]),
    [
      [false, false, false],
      [true, false, false],
      [false, true, false],
    ]
  );
});

function playoffEntries(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    country: `Association ${String(index + 1).padStart(2, "0")}`,
    club: `Club ${String(index + 1).padStart(2, "0")}`,
    position: 1,
    stage: "playoff" as const,
  }));
}

test("odd playoff pools create deterministic ties and an explicit seeded bye", () => {
  const entries = playoffEntries(7);
  const draw = buildEuropeanQualificationPlayoffDraw("ucl", 2027, entries);
  const secondDraw = buildEuropeanQualificationPlayoffDraw(
    "ucl",
    2027,
    entries
  );
  const coveredClubs = draw.matches.flatMap((match) =>
    match.isBye ? [match.home] : [match.home, match.away]
  );

  assert.equal(draw.matches.filter((match) => !match.isBye).length, 3);
  assert.equal(draw.matches.filter((match) => match.isBye).length, 1);
  assert.equal(new Set(coveredClubs).size, entries.length);
  assert.ok(draw.fallbackReason?.includes("highest-seeded bye"));
  assert.deepEqual(draw.matches, secondDraw.matches);
});

test("a one-team playoff pool records a bye instead of leaving an orphan", () => {
  const draw = buildEuropeanQualificationPlayoffDraw(
    "uel",
    2027,
    playoffEntries(1)
  );

  assert.equal(draw.matches.length, 1);
  assert.equal(draw.matches[0].isBye, true);
  assert.equal(draw.matches[0].winner, draw.matches[0].home);
  assert.ok(draw.matches[0].fallbackReason);
});

test("playoff draws do not create an invalid same-association matchup", () => {
  const sameAssociationEntries = [
    {
      country: "Austria",
      club: "Club A",
      position: 1,
      stage: "playoff" as const,
    },
    {
      country: "Austria",
      club: "Club B",
      position: 2,
      stage: "playoff" as const,
    },
  ];
  const draw = buildEuropeanQualificationPlayoffDraw(
    "ucl",
    2027,
    sameAssociationEntries
  );

  assert.equal(draw.matches.length, 2);
  assert.ok(draw.matches.every((match) => match.isBye));
  assert.ok(draw.fallbackReason?.includes("no eligible cross-association"));
});

test("qualification entries deduplicate each club into its best competition", () => {
  const entries: EuropeanQualificationEntries = {
    ucl: [
      {
        country: "Azerbaijan",
        club: "Zir?",
        position: 1,
        stage: "qualifying",
      },
    ],
    uel: [
      {
        country: "England",
        club: "Zir",
        position: 5,
        stage: "league_phase",
      },
    ],
    uecl: [
      {
        country: "Belgium",
        club: "Different Club",
        position: 3,
        stage: "playoff",
      },
    ],
  };
  const deduplicated = deduplicateEuropeanQualificationEntries(entries);

  assert.deepEqual(deduplicated.ucl.map((entry) => entry.club), ["Zir"]);
  assert.equal(deduplicated.uel.length, 0);
  assert.equal(deduplicated.uecl.length, 1);
});

test("European title holders are promoted to the next season's required competition", () => {
  const entries: EuropeanQualificationEntries = {
    ucl: [
      {
        country: "Italy",
        club: "UCL Champion",
        position: 5,
        stage: "qualifying",
      },
    ],
    uel: [
      {
        country: "Spain",
        club: "UEL Champion",
        position: 4,
        stage: "qualifying",
      },
    ],
    uecl: [
      {
        country: "England",
        club: "UECL Champion",
        position: 7,
        stage: "qualifying",
      },
    ],
  };
  const titleHolderEntries = applyEuropeanTitleHolderPlaces(entries, [
    { competition: "ucl", country: "Italy", club: "UCL Champion" },
    { competition: "ucl", country: "Spain", club: "UEL Champion" },
    { competition: "uel", country: "England", club: "UECL Champion" },
  ]);

  assert.deepEqual(
    titleHolderEntries.ucl.map(({ country, club, stage }) => ({
      country,
      club,
      stage,
    })),
    [
      { country: "Italy", club: "UCL Champion", stage: "league_phase" },
      { country: "Spain", club: "UEL Champion", stage: "league_phase" },
    ]
  );
  assert.deepEqual(
    titleHolderEntries.uel.map(({ country, club, stage }) => ({
      country,
      club,
      stage,
    })),
    [{ country: "England", club: "UECL Champion", stage: "league_phase" }]
  );
  assert.equal(titleHolderEntries.uecl.length, 0);
  assert.equal(entries.ucl[0].stage, "qualifying");
});

test(
  "UCL qualifying entrants retain their configured Q1, Q2, or Q3 entry round",
  () => {
    assert.equal(
      getEuropeanQualificationRound("ucl", "Albania", 1, "qualifying"),
      1
    );
    assert.equal(
      getEuropeanQualificationRound("ucl", "Poland", 1, "qualifying"),
      2
    );
    assert.equal(
      getEuropeanQualificationRound("ucl", "Netherlands", 3, "qualifying"),
      3
    );
    assert.equal(
      getEuropeanQualificationRound("ucl", "Austria", 2, "qualifying"),
      2
    );
    assert.equal(
      getEuropeanQualificationRound("uel", "Albania", 1, "qualifying"),
      undefined
    );
  }
);

test("league-phase roster validation requires exactly 36 unique clubs per competition", () => {
  const ucl = Array.from({ length: 36 }, (_, index) => ({
    club_name: `Club ${index + 1}`,
    country: "England",
    ovr: 75,
    ucl: true,
  }));
  const uel = Array.from({ length: 36 }, (_, index) => ({
    club_name: `UEL Club ${index + 1}`,
    uel: true,
  }));
  const uecl = Array.from({ length: 36 }, (_, index) => ({
    club_name: `UECL Club ${index + 1}`,
    country: "England",
    ovr: 75,
    uecl: true,
  }));

  assert.equal(getEuropeanLeaguePhaseParticipantCount("ucl", []), 0);
  assert.equal(getEuropeanLeaguePhaseParticipantCount("ucl", ucl), 36);
  assert.equal(
    validateEuropeanLeaguePhaseRoster([...ucl, ...uel, ...uecl]).valid,
    true
  );
  assert.equal(
    validateEuropeanLeaguePhaseRoster([
      ...ucl.slice(1),
      ...uel,
      ...uecl,
    ]).valid,
    false
  );
  assert.equal(
    validateEuropeanLeaguePhaseRoster([
      ...ucl,
      ...uel.slice(1),
      { club_name: "Club 1", uel: true },
      ...uecl,
    ]).duplicateCompetitions.length,
    1
  );
  assert.equal(
    validateEuropeanLeaguePhaseRoster([
      ...ucl,
      ...uel,
      ...uecl,
      { club_name: "Club 1", ucl: true },
    ]).valid,
    false
  );
});

test("all three competitions generate complete league-phase schedules", () => {
  const countries = [
    "England",
    "Spain",
    "Italy",
    "Germany",
    "France",
    "Netherlands",
    "Portugal",
    "Belgium",
    "Turkey",
    "Czechia",
    "Scotland",
    "Austria",
    "Switzerland",
    "Norway",
    "Denmark",
    "Greece",
    "Israel",
    "Poland",
  ];
  const roster = (["ucl", "uel", "uecl"] as const).flatMap(
    (competition) =>
      Array.from({ length: 36 }, (_, index) => {
        const country =
          countries[
            (index * 7 +
              Math.floor(index / 4) +
              (competition === "uel" ? 3 : competition === "uecl" ? 6 : 0)) %
              countries.length
          ];
        const team = {
          club_name: `${competition.toUpperCase()} Club ${String(index + 1).padStart(2, "0")}`,
          country,
          league: `${country} League`,
          ovr: 99 - index,
        };
        return competition === "ucl"
          ? { ...team, ucl: true }
          : competition === "uel"
            ? { ...team, uel: true }
            : { ...team, uecl: true };
      })
  );

  for (const competition of ["ucl", "uel", "uecl"] as const) {
    const competitionRoster = roster.filter((team) => team[competition]);
    const participants = competitionRoster
      .sort(
        (a, b) =>
          b.ovr - a.ovr || a.club_name.localeCompare(b.club_name)
      );
    const potByClub = new Map(
      participants.map((team, index) => [
        team.club_name,
        Math.floor(index / 9) + 1,
      ])
    );
    let appearances = new Map<string, number>();
    const opponentsByClub = new Map<
      string,
      Map<number, number>
    >();
    const playedPairs = new Set<string>();
    const homeGames = new Map<string, number>();

    for (let matchday = 1; matchday <= 8; matchday += 1) {
      const matches = getEuropeanLeaguePhaseRoundMatches(
        competition,
        matchday,
        competitionRoster,
        2027
      );
      assert.equal(matches.length, 18);
      appearances = new Map();
      for (const match of matches) {
        assert.notEqual(match.homeCountry, match.awayCountry);
        for (const [club, opponent] of [
          [match.home, match.away],
          [match.away, match.home],
        ]) {
          appearances.set(club, (appearances.get(club) ?? 0) + 1);
          const opponentPot = potByClub.get(opponent);
          assert.ok(opponentPot);
          const opponentCounts =
            opponentsByClub.get(club) ?? new Map<number, number>();
          opponentCounts.set(
            opponentPot,
            (opponentCounts.get(opponentPot) ?? 0) + 1
          );
          opponentsByClub.set(club, opponentCounts);
        }
        const pair = [match.home, match.away].sort().join("|");
        assert.equal(playedPairs.has(pair), false);
        playedPairs.add(pair);
        homeGames.set(match.home, (homeGames.get(match.home) ?? 0) + 1);
      }
      assert.equal(appearances.size, 36);
      assert.ok([...appearances.values()].every((count) => count === 1));
    }

    assert.equal(playedPairs.size, 144);
    assert.ok(
      [...opponentsByClub.values()].every(
        (counts) =>
          [1, 2, 3, 4].every((pot) => counts.get(pot) === 2)
      )
    );
    assert.ok(
      participants.every((team) => homeGames.get(team.club_name) === 4)
    );
    const nextSeasonMatches = getEuropeanLeaguePhaseRoundMatches(
      competition,
      1,
      competitionRoster,
      2028
    );
    const currentSeasonMatches = getEuropeanLeaguePhaseRoundMatches(
      competition,
      1,
      competitionRoster,
      2027
    );
    assert.notDeepEqual(
      currentSeasonMatches.map((match) =>
        [match.home, match.away].sort().join("|")
      ),
      nextSeasonMatches.map((match) =>
        [match.home, match.away].sort().join("|")
      )
    );
    assert.notEqual(
      getEuropeanLeaguePhaseFixtureId(
        competition,
        2027,
        1,
        currentSeasonMatches[0].home,
        currentSeasonMatches[0].away
      ),
      getEuropeanLeaguePhaseFixtureId(
        competition,
        2028,
        1,
        currentSeasonMatches[0].home,
        currentSeasonMatches[0].away
      )
    );
  }

  const previousStorage = Object.getOwnPropertyDescriptor(
    globalThis,
    "sessionStorage"
  );
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const storageValues = new Map<string, string>();
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => storageValues.get(key) ?? null,
      setItem: (key: string, value: string) => storageValues.set(key, value),
      removeItem: (key: string) => storageValues.delete(key),
    },
  });
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { dispatchEvent: () => true },
  });
  try {
    assert.deepEqual(
      getEuropeanLeaguePhaseOpponents("ucl", "Arsenal", [], 2027),
      [],
      "an unassigned competition should not fail calendar fixture generation"
    );
    for (const competition of ["ucl", "uel", "uecl"] as const) {
      const competitionRoster = roster.filter((team) => team[competition]);
      assert.deepEqual(
        getEuropeanLeaguePhaseOpponents(
          competition,
          competitionRoster[0].club_name,
          competitionRoster,
          2027
        ),
        [],
        `${competition.toUpperCase()} fixtures must stay hidden until its draw`
      );
      const schedule = Array.from({ length: 8 }, (_, index) =>
        getEuropeanLeaguePhaseRoundMatches(
          competition,
          index + 1,
          competitionRoster,
          2027
        )
      );
      saveEuropeanLeaguePhaseSchedule(
        competition,
        competitionRoster,
        2027,
        schedule
      );
      assert.equal(
        getEuropeanLeaguePhaseOpponents(
          competition,
          competitionRoster[0].club_name,
          competitionRoster,
          2027
        ).length,
        8,
        `${competition.toUpperCase()} fixtures appear after its draw`
      );
    }
  } finally {
    if (previousStorage) {
      Object.defineProperty(globalThis, "sessionStorage", previousStorage);
    } else {
      delete (globalThis as { sessionStorage?: unknown }).sessionStorage;
    }
    if (previousWindow) {
      Object.defineProperty(globalThis, "window", previousWindow);
    } else {
      delete (globalThis as { window?: unknown }).window;
    }
  }
});

test("domestic cup draw seeds change by season and remain reproducible within a season", () => {
  assert.notEqual(
    getCupDrawSeed("domestic_cup", 2027, 2027, 1),
    getCupDrawSeed("domestic_cup", 2028, 2028, 1)
  );
  assert.equal(
    getCupDrawSeed("domestic_cup", 2027, 2027, 1),
    getCupDrawSeed("domestic_cup", 2027, 2027, 1)
  );
});

test("domestic cup simulation records deterministic scores through the final", () => {
  const teams = Array.from({ length: 10 }, (_, index) => ({
    club_name: `Club ${index + 1}`,
    ovr: 60 + index,
  }));
  const first = simulateDomesticCupBracket(
    "Andorra",
    "Copa Constitució",
    2027,
    teams
  );
  const second = simulateDomesticCupBracket(
    "Andorra",
    "Copa Constitució",
    2027,
    teams
  );

  assert.deepEqual(first, second);
  assert.equal(first.length, 4);
  assert.deepEqual(
    first.map((round) => [round.name, round.matches.length]),
    [
      ["Preliminary Round", 2],
      ["Quarter-Finals", 4],
      ["Semi-Finals", 2],
      ["Final", 1],
    ]
  );
  assert.ok(
    first.every((round) =>
      round.matches.every(
        (match) =>
          match.isBye === true ||
          (/^\d+-\d+(?: \(\d+-\d+p\))?$/.test(match.score ?? "") &&
            !match.home.startsWith("Winner of") &&
            !match.away.startsWith("Winner of"))
      )
    )
  );
});

test("odd domestic cup entries receive byes before semi-finals", () => {
  const rounds = simulateDomesticCupBracket(
    "Albania",
    "Albanian Cup",
    2027,
    Array.from({ length: 5 }, (_, index) => ({
      club_name: `Club ${index + 1}`,
      ovr: 70 + index,
    }))
  );

  assert.deepEqual(
    rounds.map((round) => [round.name, round.matches.length]),
    [
      ["Preliminary Round", 1],
      ["Semi-Finals", 2],
      ["Final", 1],
    ]
  );
  assert.ok(rounds.slice(1).every((round) => round.matches.length > 0));
});

test("domestic cups without a second division use two legs through the final", () => {
  const rounds = simulateDomesticCupBracket(
    "Albania",
    "Albanian Cup",
    2027,
    Array.from({ length: 10 }, (_, index) => ({
      club_name: `Club ${index + 1}`,
      ovr: 60 + index,
    })),
    true
  );

  assert.deepEqual(
    rounds.map((round) => [round.name, round.matches.length]),
    [
      ["Preliminary Round", 2],
      ["Quarter-Finals", 4],
      ["Semi-Finals", 2],
      ["Final", 1],
    ]
  );
  assert.ok(
    rounds.every((round) =>
      round.matches.every(
        (match) =>
          /^\d+-\d+(?: \(\d+-\d+p\))?$/.test(match.score ?? "") &&
          /^\d+-\d+$/.test(match.firstLegScore ?? "") &&
          /^\d+-\d+$/.test(match.secondLegScore ?? "")
      )
    )
  );
  for (const round of rounds) {
    for (const match of round.matches) {
      const aggregate = /^(\d+)-(\d+)/.exec(match.score ?? "");
      const firstLeg = /^(\d+)-(\d+)$/.exec(match.firstLegScore ?? "");
      const secondLeg = /^(\d+)-(\d+)$/.exec(match.secondLegScore ?? "");
      assert.ok(aggregate && firstLeg && secondLeg);
      assert.equal(
        Number(aggregate[1]),
        Number(firstLeg[1]) + Number(secondLeg[1])
      );
      assert.equal(
        Number(aggregate[2]),
        Number(firstLeg[2]) + Number(secondLeg[2])
      );
    }
  }
});

test("European match scores vary by season and club strength while allowing draws", () => {
  const currentSeasonScore = getEuropeanLeaguePhaseScore(
    "2027-10-01",
    "Club A",
    "Club B",
    80,
    70
  );
  const nextSeasonScore = getEuropeanLeaguePhaseScore(
    "2028-10-01",
    "Club A",
    "Club B",
    80,
    70
  );
  const differentRatingsScore = getEuropeanLeaguePhaseScore(
    "2027-10-01",
    "Club A",
    "Club B",
    70,
    80
  );

  assert.notDeepEqual(currentSeasonScore, nextSeasonScore);
  assert.notDeepEqual(currentSeasonScore, differentRatingsScore);
  assert.deepEqual(
    getEuropeanLeaguePhaseScore(
      "2027-10-01",
      "Club A",
      "Club B",
      70,
      80
    ),
    { homeScore: 0, awayScore: 0 }
  );
});

test("slot allocation capacity rejects duplicates even when unique count is 36", () => {
  const allocation = {
    ucl: [...Array.from({ length: 36 }, (_, index) => `Club ${index + 1}`), "Club 1"],
    uel: [],
    uecl: [],
    stageByClub: {},
  };

  assert.deepEqual(validateEuropeanLeaguePhaseCapacity([allocation]), {
    valid: false,
    clubCount: 37,
    uniqueClubCount: 36,
  });
});

test("missing European league-phase schedule is generated and persisted on demand", async () => {
  const seasonYear = 2037;
  const roster = Array.from({ length: 36 }, (_, index) => ({
    club_name: `Schedule Recovery Club ${index + 1}`,
    country: `Association ${index + 1}`,
    league: `League ${index + 1}`,
    ovr: 90 - index,
    ucl: true,
  }));
  const previousStorage = Object.getOwnPropertyDescriptor(
    globalThis,
    "sessionStorage"
  );
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const previousWorker = Object.getOwnPropertyDescriptor(globalThis, "Worker");
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
    key: (index: number) => [...values.keys()][index] ?? null,
    get length() {
      return values.size;
    },
  };
  class ScheduleWorker {
    onmessage?: (event: MessageEvent) => void;
    onerror?: (event: ErrorEvent) => void;

    postMessage(data: {
      competition: "ucl" | "uel" | "uecl";
      teamRoster: typeof roster;
      seasonYear: number;
    }) {
      queueMicrotask(() => {
        const schedule = Array.from({ length: 8 }, (_, index) =>
          getEuropeanLeaguePhaseRoundMatches(
            data.competition,
            index + 1,
            data.teamRoster,
            data.seasonYear
          )
        );
        this.onmessage?.({ data: schedule } as MessageEvent);
      });
    }

    terminate() {}
  }
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: storage,
  });
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { dispatchEvent: () => true },
  });
  Object.defineProperty(globalThis, "Worker", {
    configurable: true,
    value: ScheduleWorker,
  });
  try {
    assert.equal(
      getStoredEuropeanLeaguePhaseSchedule("ucl", roster, seasonYear),
      undefined
    );
    const schedule = await ensureEuropeanLeaguePhaseSchedule(
      "ucl",
      roster,
      seasonYear
    );
    assert.equal(schedule.length, 8);
    assert.equal(
      getStoredEuropeanLeaguePhaseSchedule("ucl", roster, seasonYear)?.length,
      8
    );
  } finally {
    for (const [key, descriptor] of [
      ["sessionStorage", previousStorage],
      ["window", previousWindow],
      ["Worker", previousWorker],
    ] as const) {
      if (descriptor) {
        Object.defineProperty(globalThis, key, descriptor);
      } else {
        delete (globalThis as Record<string, unknown>)[key];
      }
    }
  }
});
