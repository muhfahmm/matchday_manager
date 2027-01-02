export function getUnplayedScheduledFixtures<
  T extends { id: string; date: string; status: string },
>(
  fixtures: T[],
  throughDate: string,
  hasRecordedResult: (fixtureId: string) => boolean
): T[] {
  return fixtures.filter(
    (fixture) =>
      fixture.date <= throughDate &&
      fixture.status !== "played" &&
      !hasRecordedResult(fixture.id)
  );
}

export function getPlayoffLeaguesToWaitFor(
  rules: Array<{ name: string; playoffPositions: number[] }>,
  rosters: Array<{ country: string; leagueName: string }>,
  activeLeagueName?: string,
  activeLeagueCountry?: string
): string[] {
  const normalizeLeagueName = (name: string) =>
    name.toLowerCase().replace(/[^a-z0-9]/g, "");
  const availableLeagues = new Set(
    rosters
      .filter((roster) => roster.country === "England")
      .map((roster) => normalizeLeagueName(roster.leagueName))
  );
  const activeLeagueIsEngland =
    activeLeagueName &&
    (!activeLeagueCountry || activeLeagueCountry === "England");

  return rules
    .filter(
      (rule) =>
        rule.playoffPositions.length > 0 &&
        !(activeLeagueIsEngland && rule.name === activeLeagueName) &&
        availableLeagues.has(normalizeLeagueName(rule.name))
    )
    .map((rule) => rule.name);
}
