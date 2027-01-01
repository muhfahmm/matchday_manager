import type { TeamOption } from "../../../2team-picker/TeamPickerScreen";
import type { CupDrawTeamRosterEntry } from "../cup_draw/cupDrawLogic";
import {
  simulateEuropeanQualificationEntries,
  type EuropeanQualificationEntries,
} from "../../../../competitionLogic/europe/europeanSlotsLogic.ts";
import type { RecordedEuropeanFixtureResult } from "../fixtures/fixturesData";
import {
  getContinentalStandings,
  type ContinentalCompetitionTeam,
  type StandingRow,
} from "../standings/shared/standingsData.ts";

export interface AssociationCoefficientRow {
  country: string;
  rank: number;
  seasons: (number | null)[];
  total: number;
  participatingClubs: number;
}

export const ASSOCIATION_COEFFICIENTS_UPDATED_EVENT =
  "matchday-association-coefficients-updated";

export type ArchivedAssociationCoefficientSeasons = Record<
  string,
  Record<string, number>
>;
export type EuropeanCoefficientStandings = Record<
  "ucl" | "uel" | "uecl",
  StandingRow[]
>;

const ASSOCIATION_COEFFICIENT_STORAGE_KEY =
  "matchday_association_coefficients_v1";

const HISTORICAL_SEASONS = `England|23|17.375|29.464|28.680|11.416
Italy|22.357|21|21.875|19|11.500
Spain|16.571|16.062|23.892|22.093|11.031
Germany|17.125|19.357|18.421|21.785|11.750
France|12.583|16.250|17.928|18.321|10.714
Portugal|12.500|11|16.250|20.500|11.575
Belgium|14.200|14.400|15.650|11.400|12.025
Netherlands|13.500|10|15.250|9.979|10.458
Türkiye|11.800|12|10.300|11.075|10.900
Greece|2.125|11.400|12.687|14.200|8.100
Czech Republic|6.750|13.500|10.550|11.025|6.625
Denmark|5.900|8.500|7.656|12.250|12.625
Poland|7.750|6.875|11.750|15.750|4.600
Norway|5.750|8|11.812|8.050|9.225
Cyprus|5.100|3.750|10.562|12.156|4.375
Switzerland|8.500|5.200|7.050|6.200|6.937
Austria|4.900|4.800|9.650|4.100|7.200
Hungary|5.875|4.500|6.625|7.437|5.125
Scotland|3.500|6.400|9.250|5|4.325
Croatia|3.375|5.875|5.875|7.031|6
Sweden|6.250|1.875|11.375|5|2.500
Romania|6.250|3.250|7.750|5.750|3.937
Ukraine|5.700|4.100|3.600|8.312|3.625
Azerbaijan|4|5.875|2.875|5.812|5.625
Israel|6.250|8.750|2.875|2.875|3.375
Slovenia|2.125|3.875|9.093|6.375|2.625
Bulgaria|4.500|4.375|3.625|5.187|5.718
Slovakia|6|5|4.625|2.625|4.125
Russia|4.333|4.333|4.333|4.333|4.333
Serbia|5.375|1.400|3.725|5.750|4.437
Iceland|3|3.833|4.562|3.625|2
Ireland|3.375|1.500|5.343|4.250|1.875
Armenia|2.375|2.250|4.375|4.187|2.625
Latvia|2.750|1.625|3.875|2|4.875
Bosnia-Herzegovina|2|2.250|4.531|3.312|2.375
Kosovo|2.875|3|2|3.781|2.375
Finland|2.625|1.750|2.250|3.625|3.625
Kazakhstan|1.125|3.125|3|3.625|2.500
Liechtenstein|6.500|0.500|0.500|1|2.500
Albania|0.875|2.125|1.250|2.250|4.125
Moldova|3.750|2|2.125|1.500|0.875
Faroe Islands|2.250|2.750|1.500|1.750|1.625
North Macedonia|1.625|1.500|0.666|3.343|1.833
Andorra|0.666|1.666|1|2|3.500
Belarus|0.625|1.750|1.875|2.125|2.333
Lithuania|2.375|1.125|1.375|1.125|2.625
Gibraltar|0.875|0.166|1.500|3.333|2
Malta|2.625|1.500|1|2|0.500
Georgia|1.125|1.250|1.250|1.125|2.500
Estonia|1.166|0.125|1.625|1.625|2.500
Northern Ireland|1.250|1.125|1.500|1.750|1
Luxembourg|1.125|2.250|1.250|0.750|0.875
Montenegro|1|1.333|2.500|1|-
Wales|1.166|0.625|2|0.333|0.375
San Marino|0.833|0.333|0.666|0.833|0.333`;

const COUNTRY_ALIASES: Record<string, string> = {
  Czechia: "Czech Republic",
  Turkey: "Türkiye",
  "Bosnia and Herzegovina": "Bosnia-Herzegovina",
  "Republic of Ireland": "Ireland",
};

const HISTORICAL_POINTS = new Map(
  HISTORICAL_SEASONS.split("\n").map((line) => {
    const [country, ...values] = line.split("|");
    return [
      country,
      new Map(
        values.flatMap((value, index) =>
          value === "-" ? [] : [[2022 + index, Number(value)] as const]
        )
      ),
    ] as const;
  })
);

function normalizeClub(name: string): string {
  return name.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

function associationName(name: string): string {
  return COUNTRY_ALIASES[name] ?? name;
}

function getClubCountries(
  teams: readonly TeamOption[],
  roster: readonly CupDrawTeamRosterEntry[],
  entries: EuropeanQualificationEntries | null
): Map<string, string> {
  const countries = new Map<string, string>();
  for (const team of teams) {
    countries.set(normalizeClub(team.club_name), associationName(team.country));
  }
  for (const team of roster) {
    countries.set(normalizeClub(team.club_name), associationName(team.country));
  }
  for (const competition of ["ucl", "uel", "uecl"] as const) {
    for (const entry of entries?.[competition] ?? []) {
      countries.set(normalizeClub(entry.club), associationName(entry.country));
    }
  }
  return countries;
}

function getParticipatingClubs(
  roster: readonly CupDrawTeamRosterEntry[],
  entries: EuropeanQualificationEntries | null
): Map<string, Set<string>> {
  const clubsByCountry = new Map<string, Set<string>>();
  const addClub = (club: string, country: string) => {
    const key = associationName(country);
    const clubs = clubsByCountry.get(key) ?? new Set<string>();
    clubs.add(normalizeClub(club));
    clubsByCountry.set(key, clubs);
  };
  if (entries) {
    for (const competition of ["ucl", "uel", "uecl"] as const) {
      for (const entry of entries[competition]) {
        addClub(entry.club, entry.country);
      }
    }
  } else {
    for (const team of roster) {
      if (team.ucl || team.uel || team.uecl) {
        addClub(team.club_name, team.country);
      }
    }
  }
  return clubsByCountry;
}

export function getEuropeanCoefficientStandings(
  roster: readonly CupDrawTeamRosterEntry[]
): EuropeanCoefficientStandings {
  const teams: ContinentalCompetitionTeam[] = roster.map((club) => ({
    club_name: club.club_name,
    ucl: club.ucl === true,
    uel: club.uel === true,
    uecl: club.uecl === true,
  }));
  return {
    ucl: getContinentalStandings("ucl", teams),
    uel: getContinentalStandings("uel", teams),
    uecl: getContinentalStandings("uecl", teams),
  };
}

function calculateSeasonAverages(
  seasonYear: number,
  countries: Map<string, string>,
  results: readonly RecordedEuropeanFixtureResult[],
  knownParticipants: Map<string, Set<string>>,
  phaseStandings: EuropeanCoefficientStandings,
  qualificationEntries: EuropeanQualificationEntries | null,
  includePrecomputedQualificationResults: boolean
): {
  averages: Map<string, number>;
  participatingClubs: Map<string, Set<string>>;
} {
  const pointsByCountry = new Map<string, number>();
  const pointsByClub = new Map<string, number>();
  const participants = new Map<string, Set<string>>(
    [...knownParticipants].map(([country, clubs]) => [country, new Set(clubs)])
  );
  const advancedTies = new Set<string>();
  const leaguePhaseClubs = new Set<string>();
  const leaguePhasePoints = new Map<string, number>();
  const recordedQualificationLegs = new Set<string>();
  for (const competition of ["ucl", "uel", "uecl"] as const) {
    for (const row of phaseStandings[competition]) {
      if (row.played < 1) continue;
      const club = normalizeClub(row.club);
      leaguePhasePoints.set(club, row.won * 2 + row.drawn);
      leaguePhaseClubs.add(club);
    }
  }

  for (const { fixtureId, result } of results) {
    if (result.continentalCompetition === undefined) continue;
    const fixtureMatch =
      /^fix-euro-(?:(qualification|playoff|knockout|final)-)?(ucl|uel|uecl)-(\d+)/.exec(
        fixtureId
      );
    if (!fixtureMatch || Number(fixtureMatch[3]) !== seasonYear) continue;
    const competition = fixtureMatch[2] as "ucl" | "uel" | "uecl";
    if (!result.homeClub || !result.awayClub) continue;
    const home = normalizeClub(result.homeClub);
    const away = normalizeClub(result.awayClub);
    const homeCountry = countries.get(home);
    const awayCountry = countries.get(away);
    if (!homeCountry || !awayCountry) continue;
    for (const [club, country] of [
      [home, homeCountry],
      [away, awayCountry],
    ] as const) {
      const clubs = participants.get(country) ?? new Set<string>();
      clubs.add(club);
      participants.set(country, clubs);
    }

    const score =
      result.homeScore !== undefined && result.awayScore !== undefined
        ? { home: result.homeScore, away: result.awayScore }
        : (() => {
            const parsed = /^(\d+)-(\d+)/.exec(result.score);
            return parsed
              ? { home: Number(parsed[1]), away: Number(parsed[2]) }
              : null;
          })();
    if (!score) continue;

    const qualification = fixtureMatch[1] === "qualification";
    if (qualification) {
      const qualificationLeg =
        /^fix-euro-qualification-(ucl|uel|uecl)-\d+-r(\d+)-m(\d+)-l([12])-/.exec(
          fixtureId
        );
      if (qualificationLeg) {
        recordedQualificationLegs.add(
          `${qualificationLeg[1]}:${qualificationLeg[2]}:${qualificationLeg[3]}:${qualificationLeg[4]}`
        );
      }
    }
    const winPoints = qualification ? 1 : 2;
    const drawPoints = qualification ? 0.5 : 1;
    const homePoints =
      score.home === score.away
        ? drawPoints
        : score.home > score.away
          ? winPoints
          : 0;
    const awayPoints =
      score.home === score.away
        ? drawPoints
        : score.away > score.home
          ? winPoints
          : 0;
    const isLeaguePhaseMatch = fixtureId.includes("-md");
    if (!isLeaguePhaseMatch || !leaguePhasePoints.has(home)) {
      pointsByClub.set(home, (pointsByClub.get(home) ?? 0) + homePoints);
    }
    if (!isLeaguePhaseMatch || !leaguePhasePoints.has(away)) {
      pointsByClub.set(away, (pointsByClub.get(away) ?? 0) + awayPoints);
    }

    if (isLeaguePhaseMatch) {
      leaguePhaseClubs.add(home);
      leaguePhaseClubs.add(away);
    }
    const tieId = result.europeanKnockoutTieId ?? result.europeanPlayoffTieId;
    if (tieId && result.winnerClub) {
      const winner = normalizeClub(result.winnerClub);
      advancedTies.add(`${seasonYear}:${tieId}:${winner}`);
    }
  }

  if (includePrecomputedQualificationResults && qualificationEntries) {
    const processedTies = new Set<string>();
    for (const competition of ["ucl", "uel", "uecl"] as const) {
      for (const entry of qualificationEntries[competition]) {
        for (const result of entry.qualificationResults ?? []) {
          if (result.isHome !== true) continue;
          const tieKey =
            result.matchId ??
            `${competition}:${result.round}:${result.matchIndex}:${normalizeClub(entry.club)}:${normalizeClub(result.opponent)}`;
          if (processedTies.has(tieKey)) continue;
          processedTies.add(tieKey);

          for (const leg of [1, 2] as const) {
            const legKey = `${competition}:${result.round}:${result.matchIndex}:${leg}`;
            if (recordedQualificationLegs.has(legKey)) continue;
            const legScore =
              leg === 1 ? result.firstLegScore : result.secondLegScore;
            const parsedScore = legScore
              ? /^(\d+)-(\d+)/.exec(legScore)
              : null;
            if (!parsedScore) continue;
            const firstSideGoals = Number(parsedScore[1]);
            const secondSideGoals = Number(parsedScore[2]);
            const home = normalizeClub(leg === 1 ? entry.club : result.opponent);
            const away = normalizeClub(leg === 1 ? result.opponent : entry.club);
            const homeGoals = leg === 1 ? firstSideGoals : secondSideGoals;
            const awayGoals = leg === 1 ? secondSideGoals : firstSideGoals;
            const homePoints =
              homeGoals === awayGoals ? 0.5 : homeGoals > awayGoals ? 1 : 0;
            const awayPoints =
              homeGoals === awayGoals ? 0.5 : awayGoals > homeGoals ? 1 : 0;
            pointsByClub.set(home, (pointsByClub.get(home) ?? 0) + homePoints);
            pointsByClub.set(away, (pointsByClub.get(away) ?? 0) + awayPoints);
          }
        }
      }
    }
  }

  for (const [club, points] of leaguePhasePoints) {
    pointsByClub.set(club, (pointsByClub.get(club) ?? 0) + points);
  }
  for (const club of leaguePhaseClubs) {
    pointsByClub.set(club, (pointsByClub.get(club) ?? 0) + 1);
  }
  for (const entry of advancedTies) {
    const winner = entry.slice(entry.lastIndexOf(":") + 1);
    pointsByClub.set(winner, (pointsByClub.get(winner) ?? 0) + 1);
  }
  for (const [club, points] of pointsByClub) {
    const country = countries.get(club);
    if (country) {
      pointsByCountry.set(
        country,
        (pointsByCountry.get(country) ?? 0) + points
      );
    }
  }

  const averages = new Map<string, number>();
  const hasEuropeanPointsData = pointsByClub.size > 0;
  for (const [country, clubs] of participants) {
    if (hasEuropeanPointsData && clubs.size > 0) {
      averages.set(country, (pointsByCountry.get(country) ?? 0) / clubs.size);
    }
  }
  return { averages, participatingClubs: participants };
}

export function getAssociationCoefficientRows(
  currentSeasonYear: number,
  teams: readonly TeamOption[],
  europeanRoster: readonly CupDrawTeamRosterEntry[],
  qualificationEntries: EuropeanQualificationEntries | null,
  results: readonly RecordedEuropeanFixtureResult[],
  archivedSeasons: ArchivedAssociationCoefficientSeasons = {},
  phaseStandings: EuropeanCoefficientStandings = {
    ucl: [],
    uel: [],
    uecl: [],
  },
  includePrecomputedQualificationResults = false
): AssociationCoefficientRow[] {
  const seasonYears = Array.from(
    { length: 5 },
    (_, index) => currentSeasonYear - 4 + index
  );
  const countries = getClubCountries(teams, europeanRoster, qualificationEntries);
  const currentParticipants = getParticipatingClubs(
    europeanRoster,
    qualificationEntries
  );
  const canSimulateMissingQualifications =
    qualificationEntries !== null &&
    (["ucl", "uel", "uecl"] as const).every(
      (competition) => qualificationEntries[competition].length >= 36
    );
  const qualificationEntriesForScoring =
    includePrecomputedQualificationResults &&
    qualificationEntries &&
    canSimulateMissingQualifications &&
    (["ucl", "uel", "uecl"] as const).some(
      (competition) =>
        !qualificationEntries[competition].some(
          (entry) => (entry.qualificationResults?.length ?? 0) > 0
        )
    )
      ? (() => {
          const simulated = simulateEuropeanQualificationEntries(
            qualificationEntries,
            currentSeasonYear
          ).entries;
          return {
            ucl: qualificationEntries.ucl.some(
              (entry) => (entry.qualificationResults?.length ?? 0) > 0
            )
              ? qualificationEntries.ucl
              : simulated.ucl,
            uel: qualificationEntries.uel.some(
              (entry) => (entry.qualificationResults?.length ?? 0) > 0
            )
              ? qualificationEntries.uel
              : simulated.uel,
            uecl: qualificationEntries.uecl.some(
              (entry) => (entry.qualificationResults?.length ?? 0) > 0
            )
              ? qualificationEntries.uecl
              : simulated.uecl,
          };
        })()
      : qualificationEntries;
  const seasonData = new Map<
    number,
    {
      averages: Map<string, number>;
      participatingClubs: Map<string, Set<string>>;
    }
  >();
  for (const year of seasonYears) {
    if (year < 2026) continue;
    const knownParticipants =
      year === currentSeasonYear
        ? currentParticipants
        : new Map<string, Set<string>>();
    seasonData.set(
      year,
      calculateSeasonAverages(
        year,
        countries,
        results,
        knownParticipants,
        phaseStandings,
        year === currentSeasonYear ? qualificationEntriesForScoring : null,
        includePrecomputedQualificationResults && year === currentSeasonYear
      )
    );
  }

  const names = new Set<string>([
    ...HISTORICAL_POINTS.keys(),
    ...currentParticipants.keys(),
  ]);
  const rows = [...names].map((country) => {
    const seasons = seasonYears.map((year) => {
      if (year >= 2026) {
        const archivedValue = archivedSeasons[String(year)]?.[country];
        if (year < currentSeasonYear && archivedValue !== undefined) {
          return archivedValue;
        }
        const calculatedValue = seasonData.get(year)?.averages.get(country);
        if (calculatedValue !== undefined) return calculatedValue;
        if (year < currentSeasonYear) {
          return HISTORICAL_POINTS.get(country)?.get(year) ?? 0;
        }
        return currentSeasonYear > 2026 ? 0 : null;
      }
      return HISTORICAL_POINTS.get(country)?.get(year) ?? null;
    });
    const total = seasons.reduce<number>(
      (sum, value) => sum + (value ?? 0),
      0
    );
    return {
      country,
      rank: 0,
      seasons,
      total,
      participatingClubs:
        seasonData.get(currentSeasonYear)?.participatingClubs.get(country)
          ?.size ??
        currentParticipants.get(country)?.size ??
        0,
    };
  });

  rows.sort(
    (first, second) =>
      second.total - first.total || first.country.localeCompare(second.country)
  );
  return rows.map((row, index) => ({ ...row, rank: index + 1 }));
}

export function archiveAssociationCoefficientSeason(
  storage: Pick<Storage, "getItem" | "setItem">,
  saveId: string,
  seasonYear: number,
  teams: readonly TeamOption[],
  europeanRoster: readonly CupDrawTeamRosterEntry[],
  qualificationEntries: EuropeanQualificationEntries | null,
  results: readonly RecordedEuropeanFixtureResult[],
  phaseStandings: EuropeanCoefficientStandings = {
    ucl: [],
    uel: [],
    uecl: [],
  },
  includePrecomputedQualificationResults = true
): void {
  const rows = getAssociationCoefficientRows(
    seasonYear,
    teams,
    europeanRoster,
    qualificationEntries,
    results,
    {},
    phaseStandings,
    includePrecomputedQualificationResults
  );
  const season = Object.fromEntries(
    rows.flatMap((row) =>
      row.seasons[4] === null ? [] : [[row.country, row.seasons[4]]]
    )
  ) as Record<string, number>;
  const key = `${ASSOCIATION_COEFFICIENT_STORAGE_KEY}:${saveId}`;
  let history: ArchivedAssociationCoefficientSeasons = {};
  const raw = storage.getItem(key);
  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("Stored association coefficient history is invalid.");
      }
      history = parsed as ArchivedAssociationCoefficientSeasons;
    } catch (error) {
      throw new Error(
        `Could not read association coefficient history: ${
          error instanceof Error ? error.message : String(error)
        }`
      );
    }
  }
  history[String(seasonYear)] = season;
  storage.setItem(key, JSON.stringify(history));
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(ASSOCIATION_COEFFICIENTS_UPDATED_EVENT));
  }
}

export function loadArchivedAssociationCoefficientSeasons(
  storage: Pick<Storage, "getItem">,
  saveId: string
): ArchivedAssociationCoefficientSeasons {
  const raw = storage.getItem(
    `${ASSOCIATION_COEFFICIENT_STORAGE_KEY}:${saveId}`
  );
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Stored association coefficient history is invalid.");
    }
    return parsed as ArchivedAssociationCoefficientSeasons;
  } catch (error) {
    throw new Error(
      `Could not load association coefficient history: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
  }
}

export function getAssociationSeasonLabels(seasonYear: number): string[] {
  return Array.from({ length: 5 }, (_, index) => {
    const year = seasonYear - 4 + index;
    return `${String(year).slice(-2)}/${String(year + 1).slice(-2)}`;
  });
}
