-- Safe, repeatable aggregate migration for career promotion and relegation.
-- Per-table scripts are also available under databases/career/.
USE db_matchday_manager;

SET @migration_ddl = IF(
  (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tb_league' AND COLUMN_NAME = 'region') = 0,
  'ALTER TABLE tb_league ADD COLUMN region ENUM(''NORTH'', ''SOUTH'') DEFAULT NULL AFTER based_city',
  'SELECT 1'
);
PREPARE migration_stmt FROM @migration_ddl;
EXECUTE migration_stmt;
DEALLOCATE PREPARE migration_stmt;

SET @migration_ddl = IF(
  (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tb_league' AND COLUMN_NAME = 'target_tier7_pool') = 0,
  'ALTER TABLE tb_league ADD COLUMN target_tier7_pool VARCHAR(48) DEFAULT NULL AFTER region',
  'SELECT 1'
);
PREPARE migration_stmt FROM @migration_ddl;
EXECUTE migration_stmt;
DEALLOCATE PREPARE migration_stmt;

SET @migration_ddl = IF(
  (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tb_league' AND COLUMN_NAME = 'region_override') = 0,
  'ALTER TABLE tb_league ADD COLUMN region_override ENUM(''NORTH'', ''SOUTH'') DEFAULT NULL AFTER target_tier7_pool',
  'SELECT 1'
);
PREPARE migration_stmt FROM @migration_ddl;
EXECUTE migration_stmt;
DEALLOCATE PREPARE migration_stmt;

CREATE TABLE IF NOT EXISTS tb_career_league_teams (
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
);

CREATE TABLE IF NOT EXISTS tb_tier7_divisions (
  id VARCHAR(48) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  tier INT NOT NULL DEFAULT 7,
  region ENUM('NORTH', 'SOUTH') NOT NULL,
  is_placeholder BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS tb_season_history (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  save_id VARCHAR(32) NOT NULL,
  season_year INT NOT NULL,
  transition_seed VARCHAR(128) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_season_history_save_year (save_id, season_year),
  CONSTRAINT fk_season_history_save FOREIGN KEY (save_id) REFERENCES tb_saves(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS tb_season_standings_snapshot (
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
);

CREATE TABLE IF NOT EXISTS tb_season_playoff_ties (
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
);

CREATE TABLE IF NOT EXISTS tb_season_movements (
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
);

INSERT INTO tb_tier7_divisions (id, name, tier, region, is_placeholder) VALUES
  ('northern_premier_league', 'Northern Premier League', 7, 'NORTH', TRUE),
  ('southern_league_premier_central', 'Southern League Premier Central', 7, 'SOUTH', TRUE),
  ('southern_league_premier_south', 'Southern League Premier South', 7, 'SOUTH', TRUE),
  ('isthmian_league_premier', 'Isthmian League Premier', 7, 'SOUTH', TRUE)
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  tier = VALUES(tier),
  region = VALUES(region),
  is_placeholder = VALUES(is_placeholder);
