USE db_matchday_manager;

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
