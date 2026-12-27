USE db_matchday_manager;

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
