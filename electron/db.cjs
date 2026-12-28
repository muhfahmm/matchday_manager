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

const pool = mysql.createPool({
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "db_matchday_manager",
  waitForConnections: true,
  connectionLimit: 10,
});

function getRootLeagueSeedStatements() {
  const rootSql = fs.readFileSync(
    path.join(__dirname, "../databases/root.sql"),
    "utf8"
  );
  const insertPattern = /INSERT(?:\s+IGNORE)?\s+INTO\s+tb_league\b/gi;
  const statements = [];
  let match;

  while ((match = insertPattern.exec(rootSql)) !== null) {
    let inString = false;
    let end = match.index;
    for (; end < rootSql.length; end += 1) {
      if (inString && rootSql[end] === "\\") {
        end += 1;
      } else if (rootSql[end] === "'") {
        if (inString && rootSql[end + 1] === "'") {
          end += 1;
        } else {
          inString = !inString;
        }
      } else if (rootSql[end] === ";" && !inString) {
        end += 1;
        break;
      }
    }

    const statement = rootSql.slice(match.index, end);
    if (
      /INSERT(?:\s+IGNORE)?\s+INTO\s+tb_league\b/i.test(
        statement.slice(match[0].length)
      )
    ) {
      insertPattern.lastIndex = match.index + match[0].length;
      continue;
    }

    if (end > rootSql.length || rootSql[end - 1] !== ";") {
      throw new Error("An INSERT INTO tb_league statement is incomplete.");
    }
    statements.push(
      statement.replace(
        /^INSERT(?:\s+IGNORE)?\s+INTO\s+tb_league/i,
        "INSERT IGNORE INTO tb_league"
      )
    );
    insertPattern.lastIndex = end;
  }

  if (statements.length === 0) {
    throw new Error("No tb_league seed statements were found in root.sql.");
  }
  return statements;
}

async function seedMissingLeagueTeams(databasePool) {
  const statements = getRootLeagueSeedStatements();
  const connection = await databasePool.getConnection();
  try {
    await connection.beginTransaction();
    for (const statement of statements) {
      await connection.query(statement);
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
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
  updateTeamImage,
  ensurePromotionRelegationSchema: async () => {
    await ensurePromotionRelegationSchema(pool);
    await seedMissingLeagueTeams(pool);
    await seedContinentalCompetitionFlags(pool);
  },
  createCareerSave: (input) => createCareerSave(pool, input),
  getCareerTeams: (saveId) => getCareerTeams(pool, saveId),
  getSeasonMovements: (input) => getSeasonMovements(pool, input),
  applySeasonTransition: (input) => applySeasonTransition(pool, input),
};
