-- ============================================================
-- Matchday Manager - Saves Table
-- ============================================================

CREATE TABLE IF NOT EXISTS tb_saves (
  id VARCHAR(32) PRIMARY KEY,
  club_id VARCHAR(32) NOT NULL,
  manager_name VARCHAR(100) NOT NULL,
  game_date VARCHAR(32) NOT NULL,
  seed BIGINT NOT NULL,
  save_revision BIGINT UNSIGNED NOT NULL DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_saves_club (club_id),
  CONSTRAINT fk_saves_club FOREIGN KEY (club_id) REFERENCES tb_league(id) ON DELETE CASCADE ON UPDATE CASCADE
);
