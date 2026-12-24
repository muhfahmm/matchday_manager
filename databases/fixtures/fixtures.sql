-- ============================================================
-- Matchday Manager - Fixtures Table
-- ============================================================

CREATE TABLE IF NOT EXISTS tb_fixtures (
  id VARCHAR(32) PRIMARY KEY,
  league VARCHAR(100) NOT NULL,
  matchday INT NOT NULL,
  home_club_id VARCHAR(32) NOT NULL,
  away_club_id VARCHAR(32) NOT NULL,
  home_goals INT DEFAULT NULL,
  away_goals INT DEFAULT NULL,
  played BOOLEAN NOT NULL DEFAULT FALSE,
  INDEX idx_fixtures_home (home_club_id),
  INDEX idx_fixtures_away (away_club_id),
  CONSTRAINT fk_fixtures_home FOREIGN KEY (home_club_id) REFERENCES tb_league(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_fixtures_away FOREIGN KEY (away_club_id) REFERENCES tb_league(id) ON DELETE CASCADE ON UPDATE CASCADE
);
