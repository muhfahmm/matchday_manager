const path = require("path");
const mysql = require("mysql2/promise");
require("dotenv").config({ path: path.join(__dirname, "../.env.local") });
const {
  ensurePromotionRelegationSchema,
  createCareerSave,
  getCareerTeams,
  getSeasonMovements,
  applySeasonTransition,
} = require("./promotionRelegationDb.cjs");

const pool = mysql.createPool({
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "db_matchday_manager",
  waitForConnections: true,
  connectionLimit: 10,
});

async function getTeams() {
  const [rows] = await pool.query(
    "SELECT * FROM tb_league ORDER BY ovr DESC"
  );
  return rows;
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
  getPlayersByClub,
  updateTeamImage,
  ensurePromotionRelegationSchema: () => ensurePromotionRelegationSchema(pool),
  createCareerSave: (input) => createCareerSave(pool, input),
  getCareerTeams: (saveId) => getCareerTeams(pool, saveId),
  getSeasonMovements: (input) => getSeasonMovements(pool, input),
  applySeasonTransition: (input) => applySeasonTransition(pool, input),
};
