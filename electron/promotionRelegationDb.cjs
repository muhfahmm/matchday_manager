const { randomBytes } = require("crypto");
const regionalSeed = require("../databases/england_region_seed.json");
const associationPyramids = require("../databases/association_pyramid_rules.json");

const LEAGUES = {
  premier_league: { name: "Premier League", tier: 1 },
  efl_championship: { name: "EFL Championship", tier: 2 },
  efl_league_one: { name: "EFL League One", tier: 3 },
  efl_league_two: { name: "EFL League Two", tier: 4 },
  national_league: { name: "National League", tier: 5 },
  national_league_north: { name: "National League North", tier: 6 },
  national_league_south: { name: "National League South", tier: 6 },
};

const TIER_7_POOLS = {
  northern_premier_league: {
    name: "Northern Premier League",
    region: "NORTH",
  },
  southern_league_premier_central: {
    name: "Southern League Premier Central",
    region: "SOUTH",
  },
  southern_league_premier_south: {
    name: "Southern League Premier South",
    region: "SOUTH",
  },
  isthmian_league_premier: {
    name: "Isthmian League Premier",
    region: "SOUTH",
  },
};

const PYRAMID_COUNTRIES = Object.keys(associationPyramids);

const TABLE_DDL = [
  `CREATE TABLE IF NOT EXISTS tb_career_league_teams (
    save_id VARCHAR(32) NOT NULL,
    team_id VARCHAR(32) NOT NULL,
    league VARCHAR(100) NOT NULL,
    tier INT NOT NULL,
    region ENUM('NORTH', 'SOUTH') DEFAULT NULL,
    target_tier7_pool VARCHAR(48) DEFAULT NULL,
    region_override ENUM('NORTH', 'SOUTH') DEFAULT NULL,
    PRIMARY KEY (save_id, team_id),
    INDEX idx_career_league_teams_division (save_id, league),
    CONSTRAINT fk_career_league_teams_save FOREIGN KEY (save_id) REFERENCES tb_saves(id) ON DELETE CASCADE,
    CONSTRAINT fk_career_league_teams_team FOREIGN KEY (team_id) REFERENCES tb_league(id) ON DELETE CASCADE ON UPDATE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS tb_tier7_divisions (
    id VARCHAR(48) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    tier INT NOT NULL DEFAULT 7,
    region ENUM('NORTH', 'SOUTH') NOT NULL,
    is_placeholder BOOLEAN NOT NULL DEFAULT TRUE
  )`,
  `CREATE TABLE IF NOT EXISTS tb_season_history (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    save_id VARCHAR(32) NOT NULL,
    season_year INT NOT NULL,
    transition_seed VARCHAR(128) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_season_history_save_year (save_id, season_year),
    CONSTRAINT fk_season_history_save FOREIGN KEY (save_id) REFERENCES tb_saves(id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS tb_season_standings_snapshot (
    save_id VARCHAR(32) NOT NULL,
    season_year INT NOT NULL,
    league VARCHAR(100) NOT NULL,
    team_id VARCHAR(32) NOT NULL,
    position INT NOT NULL,
    played INT NOT NULL,
    won INT NOT NULL,
    drawn INT NOT NULL,
    lost INT NOT NULL,
    goals_for INT NOT NULL,
    goals_against INT NOT NULL,
    points INT NOT NULL,
    PRIMARY KEY (save_id, season_year, league, team_id),
    INDEX idx_season_snapshot_position (save_id, season_year, league, position),
    CONSTRAINT fk_season_snapshot_save FOREIGN KEY (save_id) REFERENCES tb_saves(id) ON DELETE CASCADE,
    CONSTRAINT fk_season_snapshot_team FOREIGN KEY (team_id) REFERENCES tb_league(id) ON DELETE CASCADE ON UPDATE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS tb_season_playoff_ties (
    save_id VARCHAR(32) NOT NULL,
    season_year INT NOT NULL,
    league VARCHAR(100) NOT NULL,
    stage VARCHAR(24) NOT NULL,
    home_team_id VARCHAR(32) NOT NULL,
    away_team_id VARCHAR(32) NOT NULL,
    winner_team_id VARCHAR(32) NOT NULL,
    PRIMARY KEY (save_id, season_year, league, stage, home_team_id, away_team_id),
    CONSTRAINT fk_season_playoff_save FOREIGN KEY (save_id) REFERENCES tb_saves(id) ON DELETE CASCADE,
    CONSTRAINT fk_season_playoff_home FOREIGN KEY (home_team_id) REFERENCES tb_league(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_season_playoff_away FOREIGN KEY (away_team_id) REFERENCES tb_league(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_season_playoff_winner FOREIGN KEY (winner_team_id) REFERENCES tb_league(id) ON DELETE CASCADE ON UPDATE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS tb_season_movements (
    save_id VARCHAR(32) NOT NULL,
    season_year INT NOT NULL,
    team_id VARCHAR(32) NOT NULL,
    from_league VARCHAR(100) NOT NULL,
    to_league VARCHAR(100) NOT NULL,
    movement ENUM('promotion', 'relegation') NOT NULL,
    position INT NOT NULL,
    reason ENUM('automatic', 'playoff', 'regional_assignment') NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (save_id, season_year, team_id),
    CONSTRAINT fk_season_movement_save FOREIGN KEY (save_id) REFERENCES tb_saves(id) ON DELETE CASCADE,
    CONSTRAINT fk_season_movement_team FOREIGN KEY (team_id) REFERENCES tb_league(id) ON DELETE CASCADE ON UPDATE CASCADE
  )`,
];

function normalizeCity(city) {
  return (city || "")
    .toLowerCase()
    .replace(/\s*\([^)]*\)/g, "")
    .replace(/[^a-z0-9 -]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function getSeedRegion(team) {
  if (team.league === "National League North") return "NORTH";
  if (team.league === "National League South") return "SOUTH";
  const city = normalizeCity(team.based_city);
  return regionalSeed.northCities.includes(city) ? "NORTH" : "SOUTH";
}

function getSeedTier7Pool(team, region) {
  if (team.league === "National League North") {
    return "northern_premier_league";
  }
  const city = normalizeCity(team.based_city);
  const cityPool = regionalSeed.tier7PoolByCity[city];
  if (cityPool) return cityPool;
  return region === "NORTH"
    ? "northern_premier_league"
    : regionalSeed.southDefaultTier7Pool;
}

async function ensureColumn(pool, column, definition) {
  const [rows] = await pool.query(
    `SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tb_league' AND COLUMN_NAME = ?`,
    [column]
  );
  if (rows.length === 0) {
    await pool.query(`ALTER TABLE tb_league ADD COLUMN ${column} ${definition}`);
  }
}

async function ensureSaveRevisionColumn(pool) {
  const [rows] = await pool.query(
    `SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tb_saves' AND COLUMN_NAME = 'save_revision'`
  );
  if (rows.length === 0) {
    await pool.query(
      "ALTER TABLE tb_saves ADD COLUMN save_revision BIGINT UNSIGNED NOT NULL DEFAULT 0"
    );
  }
}

async function ensurePromotionRelegationSchema(pool) {
  await ensureSaveRevisionColumn(pool);
  await ensureColumn(pool, "region", "ENUM('NORTH', 'SOUTH') DEFAULT NULL");
  await ensureColumn(
    pool,
    "target_tier7_pool",
    "VARCHAR(48) DEFAULT NULL"
  );
  await ensureColumn(
    pool,
    "region_override",
    "ENUM('NORTH', 'SOUTH') DEFAULT NULL"
  );
  await ensureColumn(pool, "ucl", "BOOLEAN NOT NULL DEFAULT FALSE");
  await ensureColumn(pool, "uel", "BOOLEAN NOT NULL DEFAULT FALSE");
  await ensureColumn(pool, "uecl", "BOOLEAN NOT NULL DEFAULT FALSE");
  for (const ddl of TABLE_DDL) {
    await pool.query(ddl);
  }

  const tier7Rows = Object.entries(TIER_7_POOLS).map(([id, division]) => [
    id,
    division.name,
    7,
    division.region,
    true,
  ]);
  await pool.query(
    `INSERT INTO tb_tier7_divisions (id, name, tier, region, is_placeholder)
     VALUES ?
     ON DUPLICATE KEY UPDATE name = VALUES(name), region = VALUES(region), is_placeholder = VALUES(is_placeholder)`,
    [tier7Rows]
  );

  const [teams] = await pool.query(
    `SELECT id, league, tier, based_city, region, target_tier7_pool, region_override
     FROM tb_league WHERE country = 'England'`
  );
  for (const team of teams) {
    const region = team.region_override || team.region || getSeedRegion(team);
    const targetPool =
      team.target_tier7_pool ||
      (team.tier === 6 ? getSeedTier7Pool(team, region) : null);
    if (team.region !== region || team.target_tier7_pool !== targetPool) {
      await pool.query(
        `UPDATE tb_league SET region = ?, target_tier7_pool = ? WHERE id = ?`,
        [region, targetPool, team.id]
      );
    }
  }
}

function getLeagueDescriptor(id) {
  if (LEAGUES[id]) return LEAGUES[id];
  if (TIER_7_POOLS[id]) {
    return { name: TIER_7_POOLS[id].name, tier: 7 };
  }
  throw new Error(`Unknown division identifier: ${id}`);
}

async function createCareerSave(pool, { clubId, managerName, gameDate, seed }) {
  const connection = await pool.getConnection();
  const saveId = randomBytes(16).toString("hex");
  try {
    await connection.beginTransaction();
    await connection.query(
      `INSERT INTO tb_saves (id, club_id, manager_name, game_date, seed)
       VALUES (?, ?, ?, ?, ?)`,
      [saveId, clubId, managerName, gameDate, seed]
    );
    const [result] = await connection.query(
      `INSERT INTO tb_career_league_teams
        (save_id, team_id, league, tier, region, target_tier7_pool, region_override)
       SELECT ?, id, league, tier, region, target_tier7_pool, region_override
       FROM tb_league WHERE country = 'England'`,
      [saveId]
    );
    if (result.affectedRows === 0) {
      throw new Error("Cannot create career without English league teams.");
    }
    await ensureSavedClubLeague(connection, saveId);
    await connection.commit();
    return { saveId };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function ensureSavedClubLeague(pool, saveId) {
  if (!saveId) {
    throw new Error("Career save ID is required to load career teams.");
  }

  const [savedClubs] = await pool.query(
    `SELECT l.id AS team_id, l.country, l.league
     FROM tb_saves s
     JOIN tb_league l ON l.id = s.club_id
     WHERE s.id = ?`,
    [saveId]
  );
  const savedClub = savedClubs[0];
  if (!savedClub) {
    throw new Error(`Career save ${saveId} has no registered selected club.`);
  }
  if (!savedClub.country || !savedClub.league) {
    throw new Error(`Career club ${savedClub.team_id} has no country or league.`);
  }

  const [leagueRows] = await pool.query(
    `SELECT COUNT(*) AS team_count
     FROM tb_league
     WHERE country = ? AND league = ?`,
    [savedClub.country, savedClub.league]
  );
  const expectedTeamCount = Number(leagueRows[0]?.team_count ?? 0);
  if (expectedTeamCount < 2) {
    throw new Error(
      `No complete league roster found for ${savedClub.country} - ${savedClub.league}.`
    );
  }

  await pool.query(
    `INSERT IGNORE INTO tb_career_league_teams
      (save_id, team_id, league, tier, region, target_tier7_pool, region_override)
     SELECT ?, id, league, tier, region, target_tier7_pool, region_override
     FROM tb_league
     WHERE country = ? AND league = ?`,
    [saveId, savedClub.country, savedClub.league]
  );

  // Semua tier negara karier dan negara berpiramida ikut disimpan per save.
  // INSERT IGNORE: klub yang sudah pindah divisi tidak ditimpa.
  await pool.query(
    `INSERT IGNORE INTO tb_career_league_teams
      (save_id, team_id, league, tier, region, target_tier7_pool, region_override)
     SELECT ?, id, league, tier, region, target_tier7_pool, region_override
     FROM tb_league
     WHERE country IN (?) AND league IS NOT NULL AND tier IS NOT NULL`,
    [saveId, [...new Set([...PYRAMID_COUNTRIES, savedClub.country])]]
  );

  const [careerLeagueRows] = await pool.query(
    `SELECT COUNT(*) AS team_count
     FROM tb_career_league_teams c
     JOIN tb_league l ON l.id = c.team_id
     WHERE c.save_id = ? AND l.country = ? AND l.league = ?`,
    [saveId, savedClub.country, savedClub.league]
  );
  const careerTeamCount = Number(careerLeagueRows[0]?.team_count ?? 0);
  if (careerTeamCount !== expectedTeamCount) {
    throw new Error(
      `Career roster for ${savedClub.country} - ${savedClub.league} is incomplete (${careerTeamCount}/${expectedTeamCount} clubs).`
    );
  }
}

async function getCareerTeams(pool, saveId) {
  await ensureSavedClubLeague(pool, saveId);
  await rebalanceRegionalCareerDivisions(pool, saveId);
  const [rows] = await pool.query(
    `SELECT l.*, (c.team_id = s.club_id) AS is_selected_club,
            c.league AS career_league, c.tier AS career_tier,
            c.region AS career_region, c.target_tier7_pool AS career_target_tier7_pool,
            c.region_override AS career_region_override
     FROM tb_career_league_teams c
     JOIN tb_saves s ON s.id = c.save_id
     JOIN tb_league l ON l.id = c.team_id
     WHERE c.save_id = ?
     ORDER BY c.tier, l.ovr DESC`,
    [saveId]
  );
  return rows.map((row) => ({
    ...row,
    ucl: row.ucl === true || row.ucl === 1 || row.ucl === "1",
    uel: row.uel === true || row.uel === 1 || row.uel === "1",
    uecl: row.uecl === true || row.uecl === 1 || row.uecl === "1",
    league: row.career_league,
    tier: row.career_tier,
    region: row.career_region,
    target_tier7_pool: row.career_target_tier7_pool,
    region_override: row.career_region_override,
  }));
}

async function getCareerSaveRevision(pool, saveId) {
  if (!saveId) throw new Error("Career save ID is required to read its revision.");
  const [rows] = await pool.query(
    "SELECT save_revision FROM tb_saves WHERE id = ?",
    [saveId]
  );
  if (rows.length === 0) {
    throw new Error(`Career save ${saveId} was not found.`);
  }
  const revision = Number(rows[0].save_revision);
  if (!Number.isSafeInteger(revision) || revision < 0) {
    throw new Error(`Career save ${saveId} has an invalid revision.`);
  }
  return revision;
}

async function getSeasonMovements(pool, { saveId, seasonYear }) {
  if (!saveId || !Number.isInteger(seasonYear)) {
    throw new Error("Save ID and season year are required.");
  }
  let [rows] = await pool.query(
    `SELECT m.team_id, m.season_year, m.from_league, m.to_league,
            m.movement, m.position, m.reason, l.club_name
     FROM tb_season_movements m
     JOIN tb_league l ON l.id = m.team_id
     WHERE m.save_id = ? AND m.season_year = ?
     ORDER BY m.from_league, m.position`,
    [saveId, seasonYear]
  );
  if (rows.length === 0) {
    [rows] = await pool.query(
      `SELECT m.team_id, m.season_year, m.from_league, m.to_league,
              m.movement, m.position, m.reason, l.club_name
       FROM tb_season_movements m
       JOIN tb_league l ON l.id = m.team_id
       WHERE m.save_id = ? AND m.season_year <= ?
       ORDER BY m.season_year DESC, m.from_league, m.position`,
      [saveId, seasonYear]
    );
    if (rows.length > 0) {
      const latestSeason = rows[0].season_year;
      rows = rows.filter((row) => row.season_year === latestSeason);
    }
  }
  return rows;
}

async function rebalanceRegionalCareerDivisions(pool, saveId) {
  const [rows] = await pool.query(
    `SELECT c.team_id, c.league, c.region, l.based_city
     FROM tb_career_league_teams c
     JOIN tb_league l ON l.id = c.team_id
     WHERE c.save_id = ?
       AND c.league IN ('National League North', 'National League South')`,
    [saveId]
  );
  const north = rows.filter((row) => row.league === "National League North");
  const south = rows.filter((row) => row.league === "National League South");
  if (north.length + south.length !== 48) return;

  const [latest] = await pool.query(
    `SELECT MAX(season_year) AS season_year
     FROM tb_season_movements
     WHERE save_id = ?`,
    [saveId]
  );
  const seasonYear = latest[0]?.season_year;
  if (!seasonYear) return;
  const [relegated] = await pool.query(
    `SELECT m.team_id, m.to_league, l.based_city
     FROM tb_season_movements m
     JOIN tb_league l ON l.id = m.team_id
     WHERE m.save_id = ?
       AND m.season_year = ?
       AND m.from_league = 'National League'
       AND m.movement = 'relegation'
     ORDER BY m.position`,
    [saveId, seasonYear]
  );
  if (relegated.length !== 4) return;

  const southCities = new Set(["tamworth", "solihull"]);
  const preferredSouth = relegated.filter((team) =>
    southCities.has(normalizeCity(team.based_city))
  );
  const southTeamIds = new Set(
    (preferredSouth.length === 2 ? preferredSouth : relegated.slice(0, 2))
      .map((team) => team.team_id)
  );
  const relegatedTeamIds = new Set(relegated.map((team) => team.team_id));

  for (const team of relegated) {
    const moveToSouth = southTeamIds.has(team.team_id);
    await pool.query(
      `UPDATE tb_career_league_teams
       SET league = ?, tier = 6, region = ?
       WHERE save_id = ? AND team_id = ?`,
      [
        moveToSouth ? "National League South" : "National League North",
        moveToSouth ? "SOUTH" : "NORTH",
        saveId,
        team.team_id,
      ]
    );
  }

  const [balancedRows] = await pool.query(
    `SELECT c.team_id, c.league
     FROM tb_career_league_teams c
     WHERE c.save_id = ?
       AND c.league IN ('National League North', 'National League South')`,
    [saveId]
  );
  let northCount = balancedRows.filter(
    (row) => row.league === "National League North"
  ).length;
  let southCount = balancedRows.filter(
    (row) => row.league === "National League South"
  ).length;

  if (northCount > 24) {
    const candidates = balancedRows
      .filter(
        (row) =>
          row.league === "National League North" &&
          !relegatedTeamIds.has(row.team_id)
      )
      .slice(0, northCount - 24);
    for (const team of candidates) {
      await pool.query(
        `UPDATE tb_career_league_teams
         SET league = 'National League South', region = 'SOUTH'
         WHERE save_id = ? AND team_id = ?`,
        [saveId, team.team_id]
      );
      northCount -= 1;
      southCount += 1;
    }
  } else if (southCount > 24) {
    const candidates = balancedRows
      .filter(
        (row) =>
          row.league === "National League South" &&
          !relegatedTeamIds.has(row.team_id)
      )
      .slice(0, southCount - 24);
    for (const team of candidates) {
      await pool.query(
        `UPDATE tb_career_league_teams
         SET league = 'National League North', region = 'NORTH'
         WHERE save_id = ? AND team_id = ?`,
        [saveId, team.team_id]
      );
      northCount += 1;
      southCount -= 1;
    }
  }
}

function validateSeasonPayload({
  seasonYear,
  standings,
  playoffTies,
  movements,
  associationStandings = [],
  associationMovements = [],
}) {
  if (!Number.isInteger(seasonYear) || seasonYear < 1900) {
    throw new Error("Season year must be a valid integer.");
  }
  if (!Array.isArray(standings) || !Array.isArray(playoffTies) || !Array.isArray(movements)) {
    throw new Error("Season transition payload is incomplete.");
  }
  if (!Array.isArray(associationStandings) || !Array.isArray(associationMovements)) {
    throw new Error("Association transition payload is invalid.");
  }
  const movedTeamIds = new Set();
  for (const movement of associationMovements) {
    if (movedTeamIds.has(movement.teamId)) {
      throw new Error(`Team ${movement.teamId} has multiple season movements.`);
    }
    movedTeamIds.add(movement.teamId);
    const step = movement.movement === "promotion" ? -1 : 1;
    if (
      !PYRAMID_COUNTRIES.includes(movement.country) ||
      !["promotion", "relegation"].includes(movement.movement) ||
      !movement.fromLeague ||
      !movement.toLeague ||
      movement.toTier !== movement.fromTier + step
    ) {
      throw new Error(`Invalid association movement for team ${movement.teamId}.`);
    }
  }
  for (const movement of movements) {
    if (movedTeamIds.has(movement.teamId)) {
      throw new Error(`Team ${movement.teamId} has multiple season movements.`);
    }
    movedTeamIds.add(movement.teamId);
    const from = getLeagueDescriptor(movement.fromLeague);
    getLeagueDescriptor(movement.toLeague);
    if (!["promotion", "relegation"].includes(movement.movement)) {
      throw new Error(`Invalid movement type for team ${movement.teamId}.`);
    }
    if (movement.movement === "relegation" && from.tier >= 6) {
      throw new Error(`${from.name} is in the lowest active tier and cannot relegate.`);
    }
  }
}

async function applySeasonTransition(pool, payload) {
  validateSeasonPayload(payload);
  const {
    saveId,
    seasonYear,
    seed,
    standings,
    playoffTies,
    movements,
    associationStandings = [],
    associationMovements = [],
  } = payload;
  if (!saveId || typeof seed !== "string" || seed.length === 0) {
    throw new Error("Save ID and transition seed are required.");
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [saves] = await connection.query(
      "SELECT id FROM tb_saves WHERE id = ? FOR UPDATE",
      [saveId]
    );
    if (saves.length === 0) throw new Error(`Career save ${saveId} was not found.`);

    const [existing] = await connection.query(
      "SELECT id FROM tb_season_history WHERE save_id = ? AND season_year = ?",
      [saveId, seasonYear]
    );
    if (existing.length > 0) {
      await connection.commit();
      return { applied: false, alreadyApplied: true };
    }

    const [rosterRows] = await connection.query(
      `SELECT c.team_id, c.league, l.country
       FROM tb_career_league_teams c
       JOIN tb_league l ON l.id = c.team_id
       WHERE c.save_id = ? FOR UPDATE`,
      [saveId]
    );
    // Nama liga bisa sama antar negara ("Bundesliga", "Premier League").
    const rosterLeagueById = new Map(
      rosterRows
        .filter((row) => row.country === "England")
        .map((row) => [row.team_id, row.league])
    );
    const rosterKeyById = new Map(
      rosterRows.map((row) => [row.team_id, `${row.country}|${row.league}`])
    );

    for (const table of associationStandings) {
      for (const row of table.rows) {
        if (rosterKeyById.get(row.teamId) !== `${table.country}|${table.leagueName}`) {
          throw new Error(
            `Team ${row.teamId} is not in ${table.leagueName} for career ${saveId}.`
          );
        }
      }
    }
    const associationCounts = new Map();
    const bump = (key, delta) =>
      associationCounts.set(key, (associationCounts.get(key) || 0) + delta);
    for (const movement of associationMovements) {
      const from = `${movement.country}|${movement.fromLeague}`;
      if (rosterKeyById.get(movement.teamId) !== from) {
        throw new Error(
          `Team ${movement.teamId} no longer belongs to ${movement.fromLeague}.`
        );
      }
      bump(from, -1);
      bump(`${movement.country}|${movement.toLeague}`, 1);
    }
    for (const [key, delta] of associationCounts) {
      if (delta !== 0) {
        throw new Error(`${key} would change size after season transition.`);
      }
    }

    for (const table of standings) {
      const league = getLeagueDescriptor(table.league);
      if (!Array.isArray(table.rows) || table.rows.length === 0) {
        throw new Error(`Final standings are empty for ${league.name}.`);
      }
      for (const row of table.rows) {
        if (rosterLeagueById.get(row.teamId) !== league.name) {
          throw new Error(
            `Team ${row.teamId} is not in ${league.name} for career ${saveId}.`
          );
        }
      }
    }

    for (const movement of movements) {
      const from = getLeagueDescriptor(movement.fromLeague);
      if (rosterLeagueById.get(movement.teamId) !== from.name) {
        throw new Error(
          `Team ${movement.teamId} no longer belongs to ${from.name}.`
        );
      }
    }

    const projectedLeagueCounts = new Map();
    for (const league of rosterLeagueById.values()) {
      projectedLeagueCounts.set(league, (projectedLeagueCounts.get(league) || 0) + 1);
    }
    for (const movement of movements) {
      const from = getLeagueDescriptor(movement.fromLeague);
      const to = getLeagueDescriptor(movement.toLeague);
      projectedLeagueCounts.set(
        from.name,
        (projectedLeagueCounts.get(from.name) || 0) - 1
      );
      projectedLeagueCounts.set(
        to.name,
        (projectedLeagueCounts.get(to.name) || 0) + 1
      );
    }
    const standardDivisionCounts = {
      "Premier League": 20,
      "EFL Championship": 24,
      "EFL League One": 24,
      "EFL League Two": 24,
      "National League": 24,
      "National League North": 24,
      "National League South": 24,
    };
    for (const [league, expected] of Object.entries(standardDivisionCounts)) {
      const actual = projectedLeagueCounts.get(league) || 0;
      if (actual !== expected) {
        throw new Error(
          `${league} would have ${actual} clubs after season transition; expected ${expected}.`
        );
      }
    }

    await connection.query(
      `INSERT INTO tb_season_history (save_id, season_year, transition_seed)
       VALUES (?, ?, ?)`,
      [saveId, seasonYear, seed]
    );

    for (const table of [...standings, ...associationStandings]) {
      const leagueName =
        table.leagueName ?? getLeagueDescriptor(table.league).name;
      const snapshotRows = table.rows.map((row) => [
        saveId,
        seasonYear,
        leagueName,
        row.teamId,
        row.position,
        row.played,
        row.won,
        row.drawn,
        row.lost,
        row.goalsFor,
        row.goalsAgainst,
        row.points,
      ]);
      await connection.query(
        `INSERT INTO tb_season_standings_snapshot
          (save_id, season_year, league, team_id, position, played, won, drawn, lost, goals_for, goals_against, points)
         VALUES ?`,
        [snapshotRows]
      );
    }

    for (const tie of playoffTies) {
      await connection.query(
        `INSERT INTO tb_season_playoff_ties
          (save_id, season_year, league, stage, home_team_id, away_team_id, winner_team_id)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          saveId,
          seasonYear,
          getLeagueDescriptor(tie.league).name,
          tie.stage,
          tie.homeTeamId,
          tie.awayTeamId,
          tie.winnerTeamId,
        ]
      );
    }

    for (const movement of movements) {
      const from = getLeagueDescriptor(movement.fromLeague);
      const to = getLeagueDescriptor(movement.toLeague);
      const toRegion =
        movement.toLeague === "national_league_north"
          ? "NORTH"
          : movement.toLeague === "national_league_south"
            ? "SOUTH"
            : null;
      const targetTier7Pool = TIER_7_POOLS[movement.toLeague]
        ? movement.toLeague
        : null;
      await connection.query(
        `UPDATE tb_career_league_teams
         SET league = ?, tier = ?, region = COALESCE(?, region),
             target_tier7_pool = COALESCE(?, target_tier7_pool)
         WHERE save_id = ? AND team_id = ?`,
        [to.name, to.tier, toRegion, targetTier7Pool, saveId, movement.teamId]
      );
      await connection.query(
        `INSERT INTO tb_season_movements
          (save_id, season_year, team_id, from_league, to_league, movement, position, reason)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          saveId,
          seasonYear,
          movement.teamId,
          from.name,
          to.name,
          movement.movement,
          movement.position,
          movement.reason,
        ]
      );
    }

    for (const movement of associationMovements) {
      await connection.query(
        `UPDATE tb_career_league_teams SET league = ?, tier = ?
         WHERE save_id = ? AND team_id = ?`,
        [movement.toLeague, movement.toTier, saveId, movement.teamId]
      );
      await connection.query(
        `INSERT INTO tb_season_movements
          (save_id, season_year, team_id, from_league, to_league, movement, position, reason)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          saveId,
          seasonYear,
          movement.teamId,
          movement.fromLeague,
          movement.toLeague,
          movement.movement,
          movement.position,
          movement.reason,
        ]
      );
    }

    if (movements.length > 0) {
      const [updatedRows] = await connection.query(
        `SELECT team_id, league, tier
         FROM tb_career_league_teams
         WHERE save_id = ? AND team_id IN (?)`,
        [saveId, movements.map((movement) => movement.teamId)]
      );
      const updatedTeamById = new Map(
        updatedRows.map((row) => [row.team_id, row])
      );
      for (const movement of movements) {
        const destination = getLeagueDescriptor(movement.toLeague);
        const updatedTeam = updatedTeamById.get(movement.teamId);
        if (
          !updatedTeam ||
          updatedTeam.league !== destination.name ||
          Number(updatedTeam.tier) !== destination.tier
        ) {
          throw new Error(
            `Could not persist ${movement.club} in ${destination.name} (tier ${destination.tier}).`
          );
        }
      }
    }

    await connection.query(
      "UPDATE tb_saves SET game_date = ?, save_revision = save_revision + 1 WHERE id = ?",
      [`${seasonYear + 1}-07-01`, saveId]
    );
    await connection.commit();
    return { applied: true, alreadyApplied: false };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = {
  ensureSaveRevisionColumn,
  ensurePromotionRelegationSchema,
  createCareerSave,
  getCareerTeams,
  getCareerSaveRevision,
  getSeasonMovements,
  applySeasonTransition,
};