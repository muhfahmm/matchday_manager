USE db_matchday_manager;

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
