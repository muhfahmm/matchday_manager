const path = require("path");
const fs = require("fs");
const mysql = require("mysql2/promise");
require("dotenv").config({ path: path.join(__dirname, "../.env.local") });
const {
  ensurePromotionRelegationSchema,
  createCareerSave,
  getCareerTeams,
  getSeasonMovements,
  applySeasonTransition,
} = require("./promotionRelegationDb.cjs");
const {
  seedContinentalCompetitionFlags,
} = require("./continentalCompetitionFlags.cjs");

const databaseHost = process.env.DB_HOST || "127.0.0.1";
const allowsLocalPublicKeyRetrieval = ["localhost", "127.0.0.1", "::1"].includes(
  databaseHost.toLowerCase()
);

const pool = mysql.createPool({
  host: databaseHost,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "db_matchday_manager",
  allowPublicKeyRetrieval: allowsLocalPublicKeyRetrieval,
  waitForConnections: true,
  connectionLimit: 10,
});

function splitSqlStatements(source) {
  const statements = [];
  let statement = "";
  let quote = null;
  let lineComment = false;
  let blockComment = false;

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    const next = source[index + 1];

    if (lineComment) {
      if (char === "\n") {
        lineComment = false;
        statement += "\n";
      }
      continue;
    }
    if (blockComment) {
      if (char === "*" && next === "/") {
        blockComment = false;
        index += 1;
        statement += " ";
      }
      continue;
    }
    if (quote) {
      statement += char;
      if (char === "\\" && quote !== "`" && next) {
        statement += next;
        index += 1;
      } else if (char === quote) {
        if (next === quote) {
          statement += next;
          index += 1;
        } else {
          quote = null;
        }
      }
      continue;
    }

    if (char === "'" || char === '"' || char === "`") {
      quote = char;
      statement += char;
    } else if (
      char === "-" &&
      next === "-" &&
      /\s/.test(source[index + 2] || "")
    ) {
      lineComment = true;
      index += 1;
    } else if (char === "#") {
      lineComment = true;
    } else if (char === "/" && next === "*") {
      blockComment = true;
      index += 1;
    } else if (char === ";") {
      if (statement.trim()) statements.push(statement.trim());
      statement = "";
    } else {
      statement += char;
    }
  }

  if (statement.trim()) statements.push(statement.trim());
  return statements;
}

function listSqlFiles(directory) {
  return fs
    .readdirSync(directory, { withFileTypes: true })
    .sort((first, second) => first.name.localeCompare(second.name))
    .flatMap((entry) => {
      const entryPath = path.join(directory, entry.name);
      if (entry.isDirectory()) return listSqlFiles(entryPath);
      return entry.isFile() && entry.name.toLowerCase().endsWith(".sql")
        ? [entryPath]
        : [];
    });
}

async function seedLeagueTeams(
  databasePool = pool,
  teamDataDirectory = path.join(__dirname, "../databases/team")
) {
  if (!fs.existsSync(teamDataDirectory)) {
    throw new Error(`League data directory is missing: ${teamDataDirectory}`);
  }

  let insertedRows = 0;
  for (const filePath of listSqlFiles(teamDataDirectory)) {
    const source = fs.readFileSync(filePath, "utf8").replace(/^\uFEFF/, "");
    const statements = splitSqlStatements(source);
    const inserts = statements.filter((statement) =>
      /^INSERT\s+(?:IGNORE\s+)?INTO\s+tb_league\b/i.test(statement)
    );
    const clubNameUpdates = statements.filter((statement) =>
      /^UPDATE\s+tb_league\s+SET\s+club_name\s*=/i.test(statement)
    );

    for (const statement of inserts) {
      const idempotentInsert = statement.replace(
        /^INSERT\s+(?:IGNORE\s+)?INTO\s+tb_league\b/i,
        "INSERT INTO tb_league"
      ) + " ON DUPLICATE KEY UPDATE id = id";
      try {
        const [result] = await databasePool.query(idempotentInsert);
        insertedRows += result.affectedRows ?? 0;
      } catch (error) {
        console.error(`Could not seed league data from ${filePath}.`, error);
        throw new Error(`Could not seed league data from ${path.basename(filePath)}.`);
      }
    }

    for (const statement of clubNameUpdates) {
      try {
        await databasePool.query(statement);
      } catch (error) {
        console.error(`Could not update league data from ${filePath}.`, error);
        throw new Error(`Could not update league data from ${path.basename(filePath)}.`);
      }
    }
  }

  if (insertedRows > 0) {
    console.info(`Added ${insertedRows} league teams from the bundled database.`);
  }
}

async function seedPlayers(
  databasePool = pool,
  playerDataDirectory = path.join(__dirname, "../databases/player")
) {
  if (!fs.existsSync(playerDataDirectory)) {
    throw new Error(`Player data directory is missing: ${playerDataDirectory}`);
  }

  let insertedRows = 0;
  for (const filePath of listSqlFiles(playerDataDirectory)) {
    const source = fs.readFileSync(filePath, "utf8").replace(/^\uFEFF/, "");
    const statements = splitSqlStatements(source);
    const tableSchemas = statements.filter((statement) =>
      /^CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS\s+tb_players\b/i.test(statement)
    );
    const inserts = statements.filter((statement) =>
      /^INSERT\s+(?:IGNORE\s+)?INTO\s+tb_players\b/i.test(statement)
    );

    for (const statement of tableSchemas) {
      try {
        await databasePool.query(statement);
      } catch (error) {
        console.error(`Could not create player schema from ${filePath}.`, error);
        throw new Error(`Could not create player schema from ${path.basename(filePath)}.`);
      }
    }

    for (const statement of inserts) {
      const idempotentInsert = statement.replace(
        /^INSERT\s+(?:IGNORE\s+)?INTO\s+tb_players\b/i,
        "INSERT INTO tb_players"
      ) + " ON DUPLICATE KEY UPDATE id = id";
      try {
        const [result] = await databasePool.query(idempotentInsert);
        insertedRows += result.affectedRows ?? 0;
      } catch (error) {
        console.error(`Could not seed player data from ${filePath}.`, error);
        throw new Error(`Could not seed player data from ${path.basename(filePath)}.`);
      }
    }
  }

  if (insertedRows > 0) {
    console.info(`Added ${insertedRows} players from the bundled database.`);
  }
}

async function getTeams() {
  const [rows] = await pool.query(
    "SELECT * FROM tb_league ORDER BY ovr DESC"
  );
  return rows.map(normalizeCompetitionFlags);
}

async function getContinentalTeams() {
  const [rows] = await pool.query(
    `SELECT club_name, ucl, uel, uecl
     FROM tb_league
     WHERE ucl = TRUE OR uel = TRUE OR uecl = TRUE
     ORDER BY club_name`
  );
  return rows.map(normalizeCompetitionFlags);
}

function normalizeCompetitionFlags(row) {
  return {
    ...row,
    ucl: row.ucl === true || row.ucl === 1 || row.ucl === "1",
    uel: row.uel === true || row.uel === 1 || row.uel === "1",
    uecl: row.uecl === true || row.uecl === 1 || row.uecl === "1",
  };
}

async function getPlayersByClub(clubId) {
  const [rows] = await pool.query(
    "SELECT id, club_id, name, nationality, nationality_iso, primary_position AS position, primary_position, secondary_position, tertiary_position, age, ovr, pot, wage FROM tb_players WHERE club_id = ? ORDER BY ovr DESC",
    [clubId]
  );
  return rows;
}

const PLAYER_SEARCH_PAGE_SIZE = 500;

async function searchPlayers(filters, databasePool = pool) {
  if (!filters || typeof filters !== "object" || Array.isArray(filters)) {
    throw new Error("Player search filters are invalid.");
  }

  const query =
    filters.query === undefined ? "" : filters.query;
  const clubId =
    filters.clubId === undefined ? "" : filters.clubId;
  const excludeClubId =
    filters.excludeClubId === undefined ? "" : filters.excludeClubId;
  const position =
    filters.position === undefined ? "" : filters.position;
  const role = filters.role === undefined ? "" : filters.role;
  const nationality =
    filters.nationality === undefined ? "" : filters.nationality;
  const country = filters.country === undefined ? "" : filters.country;
  const league = filters.league === undefined ? "" : filters.league;
  const offset = filters.offset === undefined ? 0 : filters.offset;
  const minimumAge =
    filters.minimumAge === undefined || filters.minimumAge === null
      ? null
      : filters.minimumAge;
  const minimumOvr =
    filters.minimumOvr === undefined || filters.minimumOvr === null
      ? null
      : filters.minimumOvr;
  const maximumAge =
    filters.maximumAge === undefined || filters.maximumAge === null
      ? null
      : filters.maximumAge;
  const maximumOvr =
    filters.maximumOvr === undefined || filters.maximumOvr === null
      ? null
      : filters.maximumOvr;

  if (
    typeof query !== "string" ||
    query.length > 100 ||
    typeof clubId !== "string" ||
    typeof excludeClubId !== "string" ||
    typeof position !== "string" ||
    typeof role !== "string" ||
    typeof nationality !== "string" ||
    nationality.length > 64 ||
    typeof country !== "string" ||
    country.length > 64 ||
    typeof league !== "string" ||
    league.length > 100 ||
    (!Number.isSafeInteger(offset) || offset < 0) ||
    (minimumAge !== null &&
      (!Number.isInteger(minimumAge) || minimumAge < 15 || minimumAge > 100)) ||
    (minimumOvr !== null &&
      (!Number.isInteger(minimumOvr) || minimumOvr < 0 || minimumOvr > 100)) ||
    (maximumAge !== null &&
      (!Number.isInteger(maximumAge) || maximumAge < 15 || maximumAge > 100)) ||
    (maximumOvr !== null &&
      (!Number.isInteger(maximumOvr) || maximumOvr < 0 || maximumOvr > 100)) ||
    (minimumAge !== null && maximumAge !== null && minimumAge > maximumAge) ||
    (minimumOvr !== null && maximumOvr !== null && minimumOvr > maximumOvr)
  ) {
    throw new Error("Player search filters contain invalid values.");
  }

  const normalizedQuery = query.trim();
  const normalizedClubId = clubId.trim();
  const normalizedExcludeClubId = excludeClubId.trim();
  const normalizedPosition = position.trim();
  const normalizedRole = role.trim();
  const normalizedNationality = nationality.trim();
  const normalizedCountry = country.trim();
  const normalizedLeague = league.trim();
  const rolePositions = {
    goalkeeper: ["GK"],
    defender: ["LB", "LCB", "CB", "RCB", "RB", "LWB", "RWB"],
    midfielder: [
      "DM",
      "CDM",
      "CM",
      "LCM",
      "RCM",
      "CAM",
      "LM",
      "RM",
    ],
    forward: ["LW", "RW", "CF", "ST", "FW"],
  };
  if (
    normalizedRole &&
    !Object.prototype.hasOwnProperty.call(rolePositions, normalizedRole)
  ) {
    throw new Error("Player search filters contain invalid values.");
  }
  if (
    !normalizedQuery &&
    !normalizedClubId &&
    !normalizedPosition &&
    !normalizedRole &&
    !normalizedNationality &&
    !normalizedCountry &&
    !normalizedLeague &&
    minimumAge === null &&
    minimumOvr === null &&
    maximumAge === null &&
    maximumOvr === null
  ) {
    throw new Error("Enter at least one player search filter.");
  }

  const conditions = [];
  const parameters = [];
  if (normalizedQuery) {
    conditions.push(
      "(INSTR(LOWER(p.name), LOWER(?)) > 0 OR INSTR(LOWER(p.nationality), LOWER(?)) > 0)"
    );
    parameters.push(normalizedQuery, normalizedQuery);
  }
  if (normalizedClubId) {
    conditions.push("p.club_id = ?");
    parameters.push(normalizedClubId);
  }
  if (normalizedExcludeClubId) {
    conditions.push("p.club_id <> ?");
    parameters.push(normalizedExcludeClubId);
  }
  if (normalizedCountry) {
    conditions.push("l.country = ?");
    parameters.push(normalizedCountry);
  }
  if (normalizedLeague) {
    conditions.push("l.league = ?");
    parameters.push(normalizedLeague);
  }
  if (normalizedPosition) {
    conditions.push(
      "(p.primary_position = ? OR p.secondary_position = ? OR p.tertiary_position = ?)"
    );
    parameters.push(
      normalizedPosition,
      normalizedPosition,
      normalizedPosition
    );
  }
  if (normalizedRole) {
    const positions = rolePositions[normalizedRole];
    const placeholders = positions.map(() => "?").join(", ");
    conditions.push(
      `(p.primary_position IN (${placeholders}) OR p.secondary_position IN (${placeholders}) OR p.tertiary_position IN (${placeholders}))`
    );
    parameters.push(...positions, ...positions, ...positions);
  }
  if (normalizedNationality) {
    conditions.push("INSTR(LOWER(p.nationality), LOWER(?)) > 0");
    parameters.push(normalizedNationality);
  }
  if (minimumAge !== null) {
    conditions.push("p.age >= ?");
    parameters.push(minimumAge);
  }
  if (maximumAge !== null) {
    conditions.push("p.age <= ?");
    parameters.push(maximumAge);
  }
  if (minimumOvr !== null) {
    conditions.push("p.ovr >= ?");
    parameters.push(minimumOvr);
  }
  if (maximumOvr !== null) {
    conditions.push("p.ovr <= ?");
    parameters.push(maximumOvr);
  }

  const [rows] = await databasePool.query(
    `SELECT p.id, p.club_id, l.club_name, l.country, l.league,
            p.name, p.nationality, p.nationality_iso,
            p.primary_position AS position, p.primary_position, p.secondary_position,
            p.tertiary_position, p.age, p.ovr, p.pot, p.wage
     FROM tb_players p
     LEFT JOIN tb_league l ON l.id = p.club_id
     WHERE ${conditions.join(" AND ")}
     ORDER BY p.ovr DESC, p.name ASC, p.id ASC
     LIMIT ${PLAYER_SEARCH_PAGE_SIZE} OFFSET ?`,
    [...parameters, offset]
  );
  return rows;
}

async function updateTeamImage(clubId, field, imageData) {
  const allowed = new Set([
    "logo_image",
    "kit_home_image",
    "kit_away_image",
    "kit_third_image",
  ]);
  if (!allowed.has(field)) {
    throw new Error("Invalid image field");
  }
  await pool.query(`UPDATE tb_league SET ${field} = ? WHERE id = ?`, [
    imageData,
    clubId,
  ]);
  return { ok: true };
}

module.exports = {
  pool,
  getTeams,
  getContinentalTeams,
  getPlayersByClub,
  searchPlayers,
  updateTeamImage,
  seedLeagueTeams,
  seedPlayers,
  ensurePromotionRelegationSchema: async () => {
    await seedLeagueTeams();
    await seedPlayers();
    await ensurePromotionRelegationSchema(pool);
    await seedContinentalCompetitionFlags(pool);
  },
  createCareerSave: (input) => createCareerSave(pool, input),
  getCareerTeams: (saveId) => getCareerTeams(pool, saveId),
  getSeasonMovements: (input) => getSeasonMovements(pool, input),
  applySeasonTransition: (input) => applySeasonTransition(pool, input),
};
