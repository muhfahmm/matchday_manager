USE db_matchday_manager;

CREATE TABLE IF NOT EXISTS tb_season_history (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  save_id VARCHAR(32) NOT NULL,
  season_year INT NOT NULL,
  transition_seed VARCHAR(128) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_season_history_save_year (save_id, season_year),
  CONSTRAINT fk_season_history_save FOREIGN KEY (save_id) REFERENCES tb_saves(id) ON DELETE CASCADE
);
