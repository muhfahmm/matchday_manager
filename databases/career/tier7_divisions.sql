USE db_matchday_manager;

CREATE TABLE IF NOT EXISTS tb_tier7_divisions (
  id VARCHAR(48) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  tier INT NOT NULL DEFAULT 7,
  region ENUM('NORTH', 'SOUTH') NOT NULL,
  is_placeholder BOOLEAN NOT NULL DEFAULT TRUE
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
