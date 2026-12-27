USE db_matchday_manager;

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
