-- ============================================================
-- Matchday Manager - Root Database Script
-- ============================================================

DROP DATABASE IF EXISTS db_matchday_manager;
CREATE DATABASE IF NOT EXISTS db_matchday_manager;
USE db_matchday_manager;

-- ============================================================
-- Schema
-- ============================================================

CREATE TABLE IF NOT EXISTS tb_league (
  id VARCHAR(32) PRIMARY KEY,
  country VARCHAR(64) NOT NULL,
  league VARCHAR(100) NOT NULL,
  tier INT NOT NULL,
  club_name VARCHAR(100) NOT NULL,
  shortname VARCHAR(10) NOT NULL,
  ovr INT NOT NULL,
  transfer_budget BIGINT NOT NULL,
  stadium_name VARCHAR(100) NOT NULL,
  kit_home_style VARCHAR(50) NOT NULL,
  kit_away_style VARCHAR(50) NOT NULL,
  kit_third_style VARCHAR(50) NOT NULL,
  logo_image MEDIUMTEXT DEFAULT NULL,
  kit_home_image MEDIUMTEXT DEFAULT NULL,
  kit_away_image MEDIUMTEXT DEFAULT NULL,
  kit_third_image MEDIUMTEXT DEFAULT NULL,
  board_expectation VARCHAR(64) NOT NULL,
  prediction VARCHAR(64) NOT NULL,
  based_city VARCHAR(64) NOT NULL,
  region ENUM('NORTH', 'SOUTH') DEFAULT NULL,
  target_tier7_pool VARCHAR(48) DEFAULT NULL,
  region_override ENUM('NORTH', 'SOUTH') DEFAULT NULL,
  reputation_label VARCHAR(32) NOT NULL,
  founded INT NOT NULL,
  nickname VARCHAR(64) NOT NULL,
  board_culture TEXT NOT NULL,
  supporter_culture TEXT NOT NULL,
  club_status VARCHAR(32) NOT NULL,
  owner_status VARCHAR(64) NOT NULL,
  finances VARCHAR(32) NOT NULL,
  stadium_capacity VARCHAR(64) NOT NULL,
  training_facilities INT NOT NULL,
  youth_facilities INT NOT NULL,
  cup_competitions VARCHAR(128) NOT NULL,
  notable_rivals VARCHAR(128) NOT NULL,
  transfer_policy TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tb_players (
  id VARCHAR(32) PRIMARY KEY,
  club_id VARCHAR(32) NOT NULL,
  name VARCHAR(100) NOT NULL,
  nationality VARCHAR(64) NOT NULL,
  nationality_iso VARCHAR(8) NOT NULL,
  primary_position VARCHAR(16) NOT NULL,
  secondary_position VARCHAR(16) DEFAULT NULL,
  tertiary_position VARCHAR(16) DEFAULT NULL,
  age INT NOT NULL,
  ovr INT NOT NULL,
  pot INT NOT NULL,
  wage BIGINT NOT NULL,
  INDEX idx_players_club (club_id),
  CONSTRAINT fk_players_club FOREIGN KEY (club_id) REFERENCES tb_league(id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS tb_saves (
  id VARCHAR(32) PRIMARY KEY,
  club_id VARCHAR(32) NOT NULL,
  manager_name VARCHAR(100) NOT NULL,
  game_date VARCHAR(32) NOT NULL,
  seed BIGINT NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_saves_club (club_id),
  CONSTRAINT fk_saves_club FOREIGN KEY (club_id) REFERENCES tb_league(id) ON DELETE CASCADE ON UPDATE CASCADE
);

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

-- ============================================================
-- Seed Data: England - Premier League (EPL)
-- Source: databases/team/england/epl/epl.sql
-- ============================================================

INSERT INTO tb_league (id, country, league, tier, club_name, shortname, ovr, transfer_budget, stadium_name, kit_home_style, kit_away_style, kit_third_style, board_expectation, prediction, based_city, reputation_label, founded, nickname, board_culture, supporter_culture, club_status, owner_status, finances, stadium_capacity, training_facilities, youth_facilities, cup_competitions, notable_rivals, transfer_policy) VALUES
('eng-epl-ars', 'England', 'Premier League', 1, 'Arsenal', 'ARS', 85, 95000000, 'Emirates Stadium', '#EF0107', '#111827', '#1E3A8A', 'Title Challengers', 'Predicted to finish 2nd', 'London', 'Continental', 1886, 'The Gunners', 'high', 'high', 'Professional', 'Loves the club', 'Rich', '60,704 all-seater', 9, 9, 'FA Cup | Carabao Cup', 'Tottenham Hotspur, Chelsea', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-avl', 'England', 'Premier League', 1, 'Aston Villa', 'AVL', 81, 55000000, 'Villa Park', '#670E36', '#F8FAFC', '#18181B', 'Top half', 'Predicted to finish 6th', 'Birmingham', 'Continental', 1874, 'The Villans', 'med', 'med', 'Professional', 'Loves the club', 'Rich', '42,657 all-seater', 8, 8, 'FA Cup | Carabao Cup', 'Birmingham City, Wolves', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-bou', 'England', 'Premier League', 1, 'Bournemouth', 'BOU', 77, 35000000, 'Vitality Stadium', '#DA291C', '#F8FAFC', '#F472B6', 'Mid-table', 'Predicted to finish 11th', 'Bournemouth', 'National', 1899, 'The Cherries', 'med', 'med', 'Professional', 'Loves the club', 'Rich', '11,307 all-seater', 8, 8, 'FA Cup | Carabao Cup', 'Southampton', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-bre', 'England', 'Premier League', 1, 'Brentford', 'BRE', 78, 38000000, 'Gtech Community Stadium', '#E30613', '#F472B6', '#1D4ED8', 'Mid-table', 'Predicted to finish 12th', 'London', 'National', 1889, 'The Bees', 'med', 'med', 'Professional', 'Loves the club', 'Secure', '17,250 all-seater', 7, 7, 'FA Cup | Carabao Cup', 'Fulham, QPR', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-bha', 'England', 'Premier League', 1, 'Brighton & Hove Albion', 'BHA', 80, 48000000, 'Amex Stadium', '#0057B8', '#FACC15', '#0F766E', 'Mid-table', 'Predicted to finish 9th', 'Brighton', 'National', 1901, 'The Seagulls', 'med', 'med', 'Professional', 'Loves the club', 'Rich', '31,876 all-seater', 9, 9, 'FA Cup | Carabao Cup', 'Crystal Palace', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-che', 'England', 'Premier League', 1, 'Chelsea', 'CHE', 83, 90000000, 'Stamford Bridge', '#034694', '#E5E7EB', '#111827', 'UEL Qualification', 'Predicted to finish 4th', 'London', 'Continental', 1905, 'The Blues', 'high', 'high', 'Professional', 'Ambitious', 'Rich', '40,341 all-seater', 9, 9, 'FA Cup | Carabao Cup', 'Arsenal, Tottenham Hotspur', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-cov', 'England', 'Premier League', 1, 'Coventry City', 'COV', 74, 20000000, 'Coventry Building Society Arena', '#38BDF8', '#0F172A', '#F8FAFC', 'Relegation Battlers', 'Predicted to finish 18th', 'Coventry', 'National', 1883, 'The Sky Blues', 'low', 'low', 'Professional', 'Enjoying life at the club', 'Okay', '32,609 all-seater', 6, 6, 'FA Cup | Carabao Cup', 'Aston Villa, Leicester', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-cry', 'England', 'Premier League', 1, 'Crystal Palace', 'CRY', 78, 40000000, 'Selhurst Park', '#1B458F', '#FACC15', '#F8FAFC', 'Mid-table', 'Predicted to finish 13th', 'London', 'National', 1905, 'The Eagles', 'med', 'med', 'Professional', 'Loves the club', 'Secure', '25,486 all-seater', 7, 8, 'FA Cup | Carabao Cup', 'Brighton & Hove Albion', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-eve', 'England', 'Premier League', 1, 'Everton', 'EVE', 77, 32000000, 'Goodison Park', '#003399', '#18181B', '#374151', 'Mid-table', 'Predicted to finish 14th', 'Liverpool', 'National', 1878, 'The Toffees', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '39,414 all-seater', 8, 8, 'FA Cup | Carabao Cup', 'Liverpool', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-ful', 'England', 'Premier League', 1, 'Fulham', 'FUL', 78, 42000000, 'Craven Cottage', '#F8FAFC', '#DC2626', '#18181B', 'Mid-table', 'Predicted to finish 10th', 'London', 'National', 1879, 'The Cottagers', 'med', 'med', 'Professional', 'Loves the club', 'Secure', '25,700 all-seater', 7, 8, 'FA Cup | Carabao Cup', 'Chelsea, Brentford', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-hul', 'England', 'Premier League', 1, 'Hull City', 'HUL', 73, 18000000, 'MKM Stadium', '#F59E0B', '#F8FAFC', '#18181B', 'Relegation Battlers', 'Predicted to finish 20th', 'Kingston upon Hull', 'National', 1904, 'The Tigers', 'low', 'low', 'Professional', 'Ambitious', 'Okay', '25,586 all-seater', 6, 6, 'FA Cup | Carabao Cup', 'Leeds United', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-ips', 'England', 'Premier League', 1, 'Ipswich Town', 'IPS', 74, 25000000, 'Portman Road', '#0044A9', '#7F1D1D', '#18181B', 'Relegation Battlers', 'Predicted to finish 17th', 'Ipswich', 'National', 1878, 'The Tractor Boys', 'low', 'low', 'Professional', 'Loves the club', 'Secure', '29,673 all-seater', 7, 6, 'FA Cup | Carabao Cup', 'Norwich City', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-lee', 'England', 'Premier League', 1, 'Leeds United', 'LEE', 77, 35000000, 'Elland Road', '#F8FAFC', '#FACC15', '#064E3B', 'Relegation Battlers', 'Predicted to finish 16th', 'Leeds', 'National', 1919, 'The Peacocks', 'low', 'low', 'Professional', 'Ambitious', 'Secure', '37,608 all-seater', 7, 8, 'FA Cup | Carabao Cup', 'Manchester United, Chelsea', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-liv', 'England', 'Premier League', 1, 'Liverpool', 'LIV', 86, 95000000, 'Anfield', '#C8102E', '#1E293B', '#F8FAFC', 'Title Challengers', 'Predicted to finish 3rd', 'Liverpool', 'Worldwide', 1892, 'The Reds', 'high', 'high', 'Professional', 'Loves the club', 'Rich', '61,276 all-seater', 10, 9, 'FA Cup | Carabao Cup', 'Manchester United, Everton', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-mci', 'England', 'Premier League', 1, 'Manchester City', 'MCI', 87, 130000000, 'Etihad Stadium', '#6CABDD', '#1E3A8A', '#7F1D1D', 'Title Challengers', 'Predicted to finish 1st', 'Manchester', 'Worldwide', 1880, 'The Citizens', 'high', 'high', 'Professional', 'Loves the club', 'Rich', '53,400 all-seater', 10, 10, 'FA Cup | Carabao Cup', 'Manchester United, Liverpool', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-mun', 'England', 'Premier League', 1, 'Manchester United', 'MUN', 83, 85000000, 'Old Trafford', '#DA291C', '#1E3A8A', '#F8FAFC', 'UEL Qualification', 'Predicted to finish 5th', 'Manchester', 'Worldwide', 1878, 'The Red Devils', 'high', 'high', 'Professional', 'Ambitious', 'Rich', '74,310 all-seater', 9, 10, 'FA Cup | Carabao Cup', 'Liverpool, Manchester City', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-new', 'England', 'Premier League', 1, 'Newcastle United', 'NEW', 82, 75000000, 'St James'' Park', '#18181B', '#7F1D1D', '#15803D', 'UEL Qualification', 'Predicted to finish 7th', 'Newcastle upon Tyne', 'Continental', 1892, 'The Magpies', 'med', 'med', 'Professional', 'Ambitious', 'Rich', '52,257 all-seater', 8, 8, 'FA Cup | Carabao Cup', 'Sunderland', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-nfo', 'England', 'Premier League', 1, 'Nottingham Forest', 'NFO', 78, 40000000, 'City Ground', '#DD0000', '#F8FAFC', '#1E3A8A', 'Mid-table', 'Predicted to finish 15th', 'Nottingham', 'National', 1865, 'The Tricky Trees', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '30,404 all-seater', 7, 8, 'FA Cup | Carabao Cup', 'Derby County', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-sun', 'England', 'Premier League', 1, 'Sunderland', 'SUN', 74, 22000000, 'Stadium of Light', '#DC2626', '#0F172A', '#FACC15', 'Relegation Battlers', 'Predicted to finish 19th', 'Sunderland', 'National', 1879, 'The Black Cats', 'low', 'low', 'Professional', 'Loves the club', 'Secure', '49,000 all-seater', 7, 8, 'FA Cup | Carabao Cup', 'Newcastle United', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-tot', 'England', 'Premier League', 1, 'Tottenham Hotspur', 'TOT', 82, 75000000, 'Tottenham Hotspur Stadium', '#F8FAFC', '#38BDF8', '#D6D3D1', 'Top half', 'Predicted to finish 8th', 'London', 'Continental', 1882, 'Spurs', 'high', 'high', 'Professional', 'Ambitious', 'Rich', '62,850 all-seater', 9, 9, 'FA Cup | Carabao Cup', 'Arsenal, Chelsea', 'The club has been allocated a maximum of 4 ESC slots for this season.');

INSERT INTO tb_league (id, country, league, tier, club_name, shortname, ovr, transfer_budget, stadium_name, kit_home_style, kit_away_style, kit_third_style, board_expectation, prediction, based_city, reputation_label, founded, nickname, board_culture, supporter_culture, club_status, owner_status, finances, stadium_capacity, training_facilities, youth_facilities, cup_competitions, notable_rivals, transfer_policy) VALUES
('eng-chp-bir', 'England', 'EFL Championship', 2, 'Birmingham City', 'BIR', 71, 8500000, 'St Andrew''s', '#1D4ED8', '#F8FAFC', '#111827', 'Mid-table', 'Predicted to finish 12th', 'Birmingham (Bordesley)', 'National', 1875, 'The Blues', 'med', 'high', 'Professional', 'Loves the club', 'Okay', '29,409 all-seater', 6, 7, 'FA Cup | Carabao Cup', 'Aston Villa, West Bromwich Albion', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-chp-bla', 'England', 'EFL Championship', 2, 'Blackburn Rovers', 'BLA', 71, 7500000, 'Ewood Park', '#2563EB', '#1E293B', '#DC2626', 'Mid-table', 'Predicted to finish 11th', 'Blackburn', 'National', 1875, 'Rovers', 'med', 'med', 'Professional', 'Okay', 'Okay', '31,367 all-seater', 6, 7, 'FA Cup | Carabao Cup', 'Burnley, Preston North End', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-chp-bol', 'England', 'EFL Championship', 2, 'Bolton Wanderers', 'BOL', 70, 6500000, 'Toughsheet Community Stadium', '#F8FAFC', '#1E3A8A', '#DC2626', 'Avoid relegation', 'Predicted to finish 16th', 'Horwich', 'National', 1874, 'The Trotters', 'med', 'med', 'Professional', 'Okay', 'Okay', '28,723 all-seater', 6, 6, 'FA Cup | Carabao Cup', 'Wigan Athletic, Blackburn Rovers', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-chp-bri', 'England', 'EFL Championship', 2, 'Bristol City', 'BRI', 71, 8000000, 'Ashton Gate', '#DC2626', '#F8FAFC', '#111827', 'Mid-table', 'Predicted to finish 10th', 'Bristol', 'National', 1894, 'The Robins', 'med', 'med', 'Professional', 'Okay', 'Okay', '26,462 all-seater', 6, 7, 'FA Cup | Carabao Cup', 'Bristol Rovers, Cardiff City', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-chp-bur', 'England', 'EFL Championship', 2, 'Burnley', 'BUR', 74, 18000000, 'Turf Moor', '#6C1D45', '#7DD3FC', '#111827', 'Automatic Promotion', 'Predicted to finish 2nd', 'Burnley', 'National', 1882, 'The Clarets', 'high', 'high', 'Professional', 'Loves the club', 'Secure', '21,990 all-seater', 7, 7, 'FA Cup | Carabao Cup', 'Blackburn Rovers', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-chp-car', 'England', 'EFL Championship', 2, 'Cardiff City', 'CAR', 70, 6500000, 'Cardiff City Stadium', '#2563EB', '#F8FAFC', '#18181B', 'Mid-table', 'Predicted to finish 15th', 'Cardiff', 'National', 1899, 'The Bluebirds', 'med', 'med', 'Professional', 'Okay', 'Okay', '33,280 all-seater', 6, 6, 'FA Cup | Carabao Cup', 'Swansea City, Bristol City', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-chp-cha', 'England', 'EFL Championship', 2, 'Charlton Athletic', 'CHA', 69, 5500000, 'The Valley', '#DC2626', '#F8FAFC', '#111827', 'Avoid relegation', 'Predicted to finish 20th', 'London (Charlton)', 'National', 1905, 'The Addicks', 'med', 'med', 'Professional', 'Okay', 'Okay', '27,111 all-seater', 6, 7, 'FA Cup | Carabao Cup', 'Millwall, Crystal Palace', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-chp-der', 'England', 'EFL Championship', 2, 'Derby County', 'DER', 70, 7000000, 'Pride Park Stadium', '#F8FAFC', '#111827', '#3B82F6', 'Mid-table', 'Predicted to finish 14th', 'Derby', 'National', 1884, 'The Rams', 'med', 'high', 'Professional', 'Loves the club', 'Okay', '33,597 all-seater', 7, 7, 'FA Cup | Carabao Cup', 'Nottingham Forest, Leicester City', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-chp-lin', 'England', 'EFL Championship', 2, 'Lincoln City', 'LIN', 68, 4000000, 'Sincil Bank', '#DC2626', '#F8FAFC', '#1E293B', 'Avoid relegation', 'Predicted to finish 22nd', 'Lincoln', 'Regional', 1884, 'The Imps', 'med', 'med', 'Professional', 'Okay', 'Okay', '10,669 all-seater', 5, 5, 'FA Cup | Carabao Cup', 'Grimsby Town, Scunthorpe United', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-chp-mid', 'England', 'EFL Championship', 2, 'Middlesbrough', 'MID', 73, 14000000, 'Riverside Stadium', '#DC2626', '#F8FAFC', '#1E3A8A', 'Playoffs', 'Predicted to finish 5th', 'Middlesbrough', 'National', 1876, 'Boro', 'high', 'high', 'Professional', 'Loves the club', 'Secure', '34,742 all-seater', 7, 8, 'FA Cup | Carabao Cup', 'Sunderland, Newcastle United', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-chp-mil', 'England', 'EFL Championship', 2, 'Millwall', 'MIL', 70, 6500000, 'The Den', '#1E3A8A', '#F8FAFC', '#111827', 'Mid-table', 'Predicted to finish 13th', 'London (Bermondsey)', 'National', 1885, 'The Lions', 'med', 'high', 'Professional', 'Okay', 'Okay', '20,146 all-seater', 6, 6, 'FA Cup | Carabao Cup', 'West Ham United, Charlton Athletic', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-chp-nor', 'England', 'EFL Championship', 2, 'Norwich City', 'NOR', 72, 11000000, 'Carrow Road', '#FACC15', '#16A34A', '#111827', 'Playoffs', 'Predicted to finish 7th', 'Norwich', 'National', 1902, 'The Canaries', 'med', 'high', 'Professional', 'Okay', 'Secure', '27,359 all-seater', 7, 7, 'FA Cup | Carabao Cup', 'Ipswich Town', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-chp-por', 'England', 'EFL Championship', 2, 'Portsmouth', 'POR', 69, 5500000, 'Fratton Park', '#2563EB', '#F8FAFC', '#111827', 'Avoid relegation', 'Predicted to finish 19th', 'Portsmouth', 'National', 1898, 'Pompey', 'med', 'high', 'Professional', 'Loves the club', 'Okay', '20,867 all-seater', 6, 6, 'FA Cup | Carabao Cup', 'Southampton', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-chp-pne', 'England', 'EFL Championship', 2, 'Preston North End', 'PNE', 70, 6500000, 'Deepdale', '#F8FAFC', '#1E3A8A', '#FACC15', 'Mid-table', 'Predicted to finish 14th', 'Preston', 'National', 1880, 'The Lilywhites', 'med', 'med', 'Professional', 'Okay', 'Okay', '23,408 all-seater', 6, 6, 'FA Cup | Carabao Cup', 'Blackpool, Blackburn Rovers', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-chp-qpr', 'England', 'EFL Championship', 2, 'Queens Park Rangers', 'QPR', 70, 6000000, 'Loftus Road', '#2563EB', '#F8FAFC', '#111827', 'Mid-table', 'Predicted to finish 17th', 'London (Shepherd''s Bush)', 'National', 1882, 'The Hoops', 'med', 'med', 'Professional', 'Okay', 'Okay', '18,439 all-seater', 6, 6, 'FA Cup | Carabao Cup', 'Chelsea, Fulham, Brentford', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-chp-shu', 'England', 'EFL Championship', 2, 'Sheffield United', 'SHU', 74, 16000000, 'Bramall Lane', '#DC2626', '#F8FAFC', '#111827', 'Automatic Promotion', 'Predicted to finish 3rd', 'Sheffield (Highfield)', 'National', 1889, 'The Blades', 'high', 'high', 'Professional', 'Okay', 'Secure', '32,050 all-seater', 7, 7, 'FA Cup | Carabao Cup', 'Sheffield Wednesday', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-chp-sou', 'England', 'EFL Championship', 2, 'Southampton', 'SOU', 74, 18000000, 'St Mary''s Stadium', '#DC2626', '#F8FAFC', '#1E293B', 'Automatic Promotion', 'Predicted to finish 1st', 'Southampton', 'National', 1885, 'The Saints', 'high', 'high', 'Professional', 'Okay', 'Secure', '32,384 all-seater', 8, 8, 'FA Cup | Carabao Cup', 'Portsmouth', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-chp-sto', 'England', 'EFL Championship', 2, 'Stoke City', 'STO', 70, 7000000, 'bet365 Stadium', '#DC2626', '#F8FAFC', '#1E3A8A', 'Mid-table', 'Predicted to finish 15th', 'Stoke-on-Trent', 'National', 1863, 'The Potters', 'med', 'med', 'Professional', 'Okay', 'Okay', '30,089 all-seater', 7, 7, 'FA Cup | Carabao Cup', 'Port Vale', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-chp-swa', 'England', 'EFL Championship', 2, 'Swansea City', 'SWA', 70, 6500000, 'Swansea.com Stadium', '#F8FAFC', '#111827', '#0F766E', 'Mid-table', 'Predicted to finish 16th', 'Swansea', 'National', 1912, 'The Swans', 'med', 'med', 'Professional', 'Okay', 'Okay', '21,088 all-seater', 6, 7, 'FA Cup | Carabao Cup', 'Cardiff City', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-chp-wat', 'England', 'EFL Championship', 2, 'Watford', 'WAT', 72, 10000000, 'Vicarage Road', '#FACC15', '#111827', '#DC2626', 'Playoffs', 'Predicted to finish 8th', 'Watford', 'National', 1881, 'The Hornets', 'med', 'med', 'Professional', 'Okay', 'Okay', '22,200 all-seater', 7, 7, 'FA Cup | Carabao Cup', 'Luton Town', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-chp-wba', 'England', 'EFL Championship', 2, 'West Bromwich Albion', 'WBA', 72, 10000000, 'The Hawthorns', '#1E3A8A', '#F8FAFC', '#16A34A', 'Playoffs', 'Predicted to finish 6th', 'West Bromwich', 'National', 1878, 'The Baggies', 'med', 'high', 'Professional', 'Okay', 'Okay', '26,850 all-seater', 7, 7, 'FA Cup | Carabao Cup', 'Wolverhampton Wanderers, Aston Villa', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-chp-whu', 'England', 'EFL Championship', 2, 'West Ham United', 'WHU', 74, 18000000, 'London Stadium', '#7A263A', '#1BB1E7', '#111827', 'Automatic Promotion', 'Predicted to finish 4th', 'London (Stratford)', 'National', 1895, 'The Hammers', 'high', 'high', 'Professional', 'Okay', 'Rich', '62,500 all-seater', 7, 8, 'FA Cup | Carabao Cup', 'Millwall, Tottenham Hotspur', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-chp-wol', 'England', 'EFL Championship', 2, 'Wolverhampton Wanderers', 'WOL', 73, 15000000, 'Molineux Stadium', '#FDB913', '#111827', '#F8FAFC', 'Playoffs', 'Predicted to finish 5th', 'Wolverhampton', 'National', 1877, 'Wolves', 'high', 'high', 'Professional', 'Okay', 'Secure', '31,750 all-seater', 7, 7, 'FA Cup | Carabao Cup', 'West Bromwich Albion, Aston Villa', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-chp-wre', 'England', 'EFL Championship', 2, 'Wrexham', 'WRE', 69, 7500000, 'Racecourse Ground', '#DC2626', '#F8FAFC', '#111827', 'Avoid relegation', 'Predicted to finish 18th', 'Wrexham', 'National', 1864, 'The Red Dragons', 'high', 'high', 'Professional', 'Loves the club', 'Secure', '10,771 all-seater', 6, 5, 'FA Cup | Carabao Cup', 'Chester, Shrewsbury Town', 'The club has been allocated a maximum of 4 ESC slots for this season.');

INSERT INTO tb_league (id, country, league, tier, club_name, shortname, ovr, transfer_budget, stadium_name, kit_home_style, kit_away_style, kit_third_style, board_expectation, prediction, based_city, reputation_label, founded, nickname, board_culture, supporter_culture, club_status, owner_status, finances, stadium_capacity, training_facilities, youth_facilities, cup_competitions, notable_rivals, transfer_policy) VALUES
('eng-l1-wim', 'England', 'EFL League One', 3, 'AFC Wimbledon', 'WIM', 64, 1500000, 'Plough Lane', '#1E3A8A', '#FACC15', '#F8FAFC', 'Avoid relegation', 'Predicted to finish 19th', 'London (Wimbledon)', 'Regional', 2002, 'The Dons', 'high', 'high', 'Professional', 'Fan-owned', 'Okay', '9,215 all-seater', 5, 5, 'FA Cup | Carabao Cup', 'Milton Keynes Dons', 'The club has been allocated a maximum of 2 ESC slots for this season.'),
('eng-l1-bar', 'England', 'EFL League One', 3, 'Barnsley', 'BAR', 67, 2800000, 'Oakwell', '#DC2626', '#F8FAFC', '#111827', 'Playoffs', 'Predicted to finish 6th', 'Barnsley', 'Regional', 1887, 'The Tykes', 'med', 'med', 'Professional', 'Okay', 'Okay', '23,287 all-seater', 6, 6, 'FA Cup | Carabao Cup', 'Sheffield Wednesday, Leeds United', 'The club has been allocated a maximum of 2 ESC slots for this season.'),
('eng-l1-bla', 'England', 'EFL League One', 3, 'Blackpool', 'BLK', 66, 2500000, 'Bloomfield Road', '#F97316', '#F8FAFC', '#111827', 'Top half', 'Predicted to finish 8th', 'Blackpool', 'Regional', 1887, 'The Seasiders', 'med', 'med', 'Professional', 'Okay', 'Okay', '16,500 all-seater', 5, 5, 'FA Cup | Carabao Cup', 'Preston North End', 'The club has been allocated a maximum of 2 ESC slots for this season.'),
('eng-l1-bra', 'England', 'EFL League One', 3, 'Bradford City', 'BRA', 64, 1800000, 'Valley Parade', '#7C2D12', '#FACC15', '#111827', 'Mid-table', 'Predicted to finish 15th', 'Bradford', 'Regional', 1903, 'The Bantams', 'med', 'high', 'Professional', 'Okay', 'Okay', '24,840 all-seater', 5, 5, 'FA Cup | Carabao Cup', 'Leeds United, Huddersfield Town', 'The club has been allocated a maximum of 2 ESC slots for this season.'),
('eng-l1-bro', 'England', 'EFL League One', 3, 'Bromley', 'BRO', 62, 1000000, 'Hayes Lane', '#F8FAFC', '#111827', '#2563EB', 'Avoid relegation', 'Predicted to finish 23rd', 'London (Bromley)', 'Regional', 1892, 'The Ravens', 'med', 'med', 'Professional', 'Okay', 'Okay', '6,100 all-seater', 4, 4, 'FA Cup | Carabao Cup', 'Sutton United', 'The club has been allocated a maximum of 2 ESC slots for this season.'),
('eng-l1-bur', 'England', 'EFL League One', 3, 'Burton Albion', 'BRT', 63, 1200000, 'Pirelli Stadium', '#FACC15', '#111827', '#F8FAFC', 'Avoid relegation', 'Predicted to finish 21st', 'Burton upon Trent', 'Regional', 1950, 'The Brewers', 'med', 'med', 'Professional', 'Okay', 'Okay', '6,912 all-seater', 5, 4, 'FA Cup | Carabao Cup', 'Derby County', 'The club has been allocated a maximum of 2 ESC slots for this season.'),
('eng-l1-cam', 'England', 'EFL League One', 3, 'Cambridge United', 'CAM', 63, 1200000, 'Abbey Stadium', '#F59E0B', '#111827', '#F8FAFC', 'Avoid relegation', 'Predicted to finish 20th', 'Cambridge', 'Regional', 1912, 'The U''s', 'med', 'med', 'Professional', 'Okay', 'Okay', '7,937 all-seater', 5, 5, 'FA Cup | Carabao Cup', 'Peterborough United', 'The club has been allocated a maximum of 2 ESC slots for this season.'),
('eng-l1-don', 'England', 'EFL League One', 3, 'Doncaster Rovers', 'DON', 64, 1500000, 'Eco-Power Stadium', '#DC2626', '#F8FAFC', '#111827', 'Mid-table', 'Predicted to finish 14th', 'Doncaster', 'Regional', 1879, 'Donny', 'med', 'med', 'Professional', 'Okay', 'Okay', '15,231 all-seater', 5, 5, 'FA Cup | Carabao Cup', 'Rotherham United, Barnsley', 'The club has been allocated a maximum of 2 ESC slots for this season.'),
('eng-l1-hud', 'England', 'EFL League One', 3, 'Huddersfield Town', 'HUD', 68, 3500000, 'Kirklees Stadium', '#2563EB', '#F8FAFC', '#111827', 'Automatic Promotion', 'Predicted to finish 3rd', 'Huddersfield', 'National', 1908, 'The Terriers', 'high', 'high', 'Professional', 'Okay', 'Secure', '24,121 all-seater', 6, 6, 'FA Cup | Carabao Cup', 'Leeds United, Bradford City', 'The club has been allocated a maximum of 2 ESC slots for this season.'),
('eng-l1-lei', 'England', 'EFL League One', 3, 'Leicester City', 'LEI', 70, 6000000, 'King Power Stadium', '#003090', '#F8FAFC', '#111827', 'Automatic Promotion', 'Predicted to finish 1st', 'Leicester', 'National', 1884, 'The Foxes', 'high', 'high', 'Professional', 'Loves the club', 'Secure', '32,259 all-seater', 8, 8, 'FA Cup | Carabao Cup', 'Nottingham Forest, Derby County', 'The club has been allocated a maximum of 2 ESC slots for this season.'),
('eng-l1-ley', 'England', 'EFL League One', 3, 'Leyton Orient', 'LEY', 64, 1500000, 'Brisbane Road', '#DC2626', '#F8FAFC', '#111827', 'Mid-table', 'Predicted to finish 13th', 'London (Leyton)', 'Regional', 1881, 'The O''s', 'med', 'med', 'Professional', 'Okay', 'Okay', '9,271 all-seater', 5, 5, 'FA Cup | Carabao Cup', 'Southend United', 'The club has been allocated a maximum of 2 ESC slots for this season.'),
('eng-l1-lut', 'England', 'EFL League One', 3, 'Luton Town', 'LUT', 69, 4500000, 'Kenilworth Road', '#F97316', '#F8FAFC', '#1E3A8A', 'Automatic Promotion', 'Predicted to finish 2nd', 'Luton', 'National', 1885, 'The Hatters', 'high', 'high', 'Professional', 'Loves the club', 'Secure', '12,056 all-seater', 6, 6, 'FA Cup | Carabao Cup', 'Watford', 'The club has been allocated a maximum of 2 ESC slots for this season.'),
('eng-l1-man', 'England', 'EFL League One', 3, 'Mansfield Town', 'MAN', 64, 1500000, 'Field Mill', '#FACC15', '#1E3A8A', '#F8FAFC', 'Mid-table', 'Predicted to finish 16th', 'Mansfield', 'Regional', 1897, 'The Stags', 'med', 'med', 'Professional', 'Okay', 'Okay', '10,022 all-seater', 5, 4, 'FA Cup | Carabao Cup', 'Notts County, Chesterfield', 'The club has been allocated a maximum of 2 ESC slots for this season.'),
('eng-l1-mkd', 'England', 'EFL League One', 3, 'Milton Keynes Dons', 'MKD', 65, 2000000, 'Stadium MK', '#F8FAFC', '#111827', '#DC2626', 'Top half', 'Predicted to finish 11th', 'Milton Keynes', 'Regional', 2004, 'The Dons', 'med', 'low', 'Professional', 'Okay', 'Okay', '30,500 all-seater', 6, 6, 'FA Cup | Carabao Cup', 'AFC Wimbledon', 'The club has been allocated a maximum of 2 ESC slots for this season.'),
('eng-l1-not', 'England', 'EFL League One', 3, 'Notts County', 'NOT', 64, 1600000, 'Meadow Lane', '#111827', '#F8FAFC', '#2563EB', 'Mid-table', 'Predicted to finish 12th', 'Nottingham', 'Regional', 1862, 'The Magpies', 'med', 'high', 'Professional', 'Okay', 'Okay', '19,841 all-seater', 5, 5, 'FA Cup | Carabao Cup', 'Nottingham Forest, Mansfield Town', 'The club has been allocated a maximum of 2 ESC slots for this season.'),
('eng-l1-oxf', 'England', 'EFL League One', 3, 'Oxford United', 'OXF', 66, 2500000, 'Kassam Stadium', '#FACC15', '#1E3A8A', '#F8FAFC', 'Top half', 'Predicted to finish 9th', 'Oxford', 'Regional', 1893, 'The U''s', 'med', 'med', 'Professional', 'Okay', 'Okay', '12,500 all-seater', 6, 5, 'FA Cup | Carabao Cup', 'Swindon Town, Reading', 'The club has been allocated a maximum of 2 ESC slots for this season.'),
('eng-l1-pet', 'England', 'EFL League One', 3, 'Peterborough United', 'PET', 67, 2800000, 'London Road Stadium', '#2563EB', '#F8FAFC', '#111827', 'Playoffs', 'Predicted to finish 5th', 'Peterborough', 'Regional', 1934, 'The Posh', 'med', 'med', 'Professional', 'Okay', 'Okay', '15,314 all-seater', 6, 6, 'FA Cup | Carabao Cup', 'Cambridge United', 'The club has been allocated a maximum of 2 ESC slots for this season.'),
('eng-l1-ply', 'England', 'EFL League One', 3, 'Plymouth Argyle', 'PLY', 67, 3000000, 'Home Park', '#166534', '#F8FAFC', '#111827', 'Playoffs', 'Predicted to finish 7th', 'Plymouth', 'Regional', 1886, 'The Pilgrims', 'med', 'high', 'Professional', 'Okay', 'Okay', '17,900 all-seater', 6, 6, 'FA Cup | Carabao Cup', 'Exeter City', 'The club has been allocated a maximum of 2 ESC slots for this season.'),
('eng-l1-rea', 'England', 'EFL League One', 3, 'Reading', 'REA', 66, 2200000, 'Madejski Stadium', '#2563EB', '#F8FAFC', '#111827', 'Top half', 'Predicted to finish 10th', 'Reading', 'Regional', 1871, 'The Royals', 'med', 'med', 'Professional', 'Okay', 'Okay', '24,161 all-seater', 7, 7, 'FA Cup | Carabao Cup', 'Oxford United, Swindon Town', 'The club has been allocated a maximum of 2 ESC slots for this season.'),
('eng-l1-shw', 'England', 'EFL League One', 3, 'Sheffield Wednesday', 'SHW', 68, 3500000, 'Hillsborough Stadium', '#2563EB', '#F8FAFC', '#111827', 'Playoffs', 'Predicted to finish 4th', 'Sheffield (Hillsborough)', 'National', 1867, 'The Owls', 'med', 'high', 'Professional', 'Okay', 'Okay', '39,732 all-seater', 6, 6, 'FA Cup | Carabao Cup', 'Sheffield United', 'The club has been allocated a maximum of 2 ESC slots for this season.'),
('eng-l1-ste', 'England', 'EFL League One', 3, 'Stevenage', 'STE', 63, 1200000, 'Broadhall Way', '#DC2626', '#F8FAFC', '#111827', 'Avoid relegation', 'Predicted to finish 22nd', 'Stevenage', 'Regional', 1976, 'Boro', 'med', 'med', 'Professional', 'Okay', 'Okay', '7,318 all-seater', 5, 4, 'FA Cup | Carabao Cup', 'Luton Town', 'The club has been allocated a maximum of 2 ESC slots for this season.'),
('eng-l1-stk', 'England', 'EFL League One', 3, 'Stockport County', 'STK', 65, 2000000, 'Edgeley Park', '#2563EB', '#F8FAFC', '#111827', 'Mid-table', 'Predicted to finish 12th', 'Stockport (Edgeley)', 'Regional', 1883, 'The Hatters', 'med', 'high', 'Professional', 'Okay', 'Okay', '10,852 all-seater', 5, 5, 'FA Cup | Carabao Cup', 'Wrexham, Macclesfield', 'The club has been allocated a maximum of 2 ESC slots for this season.'),
('eng-l1-wig', 'England', 'EFL League One', 3, 'Wigan Athletic', 'WIG', 66, 2400000, 'Brick Community Stadium', '#2563EB', '#F8FAFC', '#111827', 'Top half', 'Predicted to finish 9th', 'Wigan', 'Regional', 1932, 'The Latics', 'med', 'med', 'Professional', 'Okay', 'Okay', '25,138 all-seater', 6, 6, 'FA Cup | Carabao Cup', 'Bolton Wanderers', 'The club has been allocated a maximum of 2 ESC slots for this season.'),
('eng-l1-wyc', 'England', 'EFL League One', 3, 'Wycombe Wanderers', 'WYC', 65, 1900000, 'Adams Park', '#1E3A8A', '#7DD3FC', '#F8FAFC', 'Mid-table', 'Predicted to finish 13th', 'High Wycombe', 'Regional', 1887, 'The Chairboys', 'med', 'med', 'Professional', 'Okay', 'Okay', '10,446 all-seater', 5, 5, 'FA Cup | Carabao Cup', 'Oxford United', 'The club has been allocated a maximum of 2 ESC slots for this season.');

INSERT INTO tb_league (id, country, league, tier, club_name, shortname, ovr, transfer_budget, stadium_name, kit_home_style, kit_away_style, kit_third_style, board_expectation, prediction, based_city, reputation_label, founded, nickname, board_culture, supporter_culture, club_status, owner_status, finances, stadium_capacity, training_facilities, youth_facilities, cup_competitions, notable_rivals, transfer_policy) VALUES
('eng-l2-acc', 'England', 'EFL League Two', 4, 'Accrington Stanley', 'ACC', 58, 450000, 'Crown Ground', '#DC2626', '#F8FAFC', '#111827', 'Avoid relegation', 'Predicted to finish 19th', 'Accrington', 'Local', 1968, 'Stanley', 'med', 'med', 'Professional', 'Okay', 'Okay', '5,450 all-seater', 4, 4, 'FA Cup | Carabao Cup', 'Morecambe', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-l2-bar', 'England', 'EFL League Two', 4, 'Barnet', 'BAR', 57, 400000, 'The Hive Stadium', '#F59E0B', '#111827', '#F8FAFC', 'Avoid relegation', 'Predicted to finish 22nd', 'London (Canons Park)', 'Local', 1888, 'The Bees', 'med', 'med', 'Professional', 'Okay', 'Okay', '6,500 all-seater', 4, 4, 'FA Cup | Carabao Cup', 'Boreham Wood', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-l2-bri', 'England', 'EFL League Two', 4, 'Bristol Rovers', 'BRR', 61, 800000, 'Memorial Stadium', '#2563EB', '#F8FAFC', '#111827', 'Playoffs', 'Predicted to finish 5th', 'Bristol (Horfield)', 'Regional', 1883, 'The Gas', 'med', 'high', 'Professional', 'Okay', 'Okay', '12,500 all-seater', 4, 4, 'FA Cup | Carabao Cup', 'Bristol City', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-l2-che', 'England', 'EFL League Two', 4, 'Cheltenham Town', 'CHE', 59, 550000, 'Whaddon Road', '#DC2626', '#F8FAFC', '#111827', 'Mid-table', 'Predicted to finish 14th', 'Cheltenham', 'Local', 1887, 'The Robins', 'med', 'med', 'Professional', 'Okay', 'Okay', '7,066 all-seater', 4, 4, 'FA Cup | Carabao Cup', 'Forest Green Rovers', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-l2-chf', 'England', 'EFL League Two', 4, 'Chesterfield', 'CHF', 60, 750000, 'SMH Group Stadium', '#2563EB', '#F8FAFC', '#111827', 'Playoffs', 'Predicted to finish 6th', 'Chesterfield', 'Regional', 1866, 'The Spireites', 'med', 'high', 'Professional', 'Okay', 'Okay', '10,504 all-seater', 4, 4, 'FA Cup | Carabao Cup', 'Mansfield Town', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-l2-col', 'England', 'EFL League Two', 4, 'Colchester United', 'COL', 58, 500000, 'Colchester Community Stadium', '#2563EB', '#F8FAFC', '#111827', 'Mid-table', 'Predicted to finish 17th', 'Colchester', 'Local', 1937, 'The U''s', 'med', 'med', 'Professional', 'Okay', 'Okay', '10,105 all-seater', 4, 4, 'FA Cup | Carabao Cup', 'Southend United', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-l2-cra', 'England', 'EFL League Two', 4, 'Crawley Town', 'CRA', 58, 500000, 'Broadfield Stadium', '#DC2626', '#F8FAFC', '#111827', 'Avoid relegation', 'Predicted to finish 20th', 'Crawley', 'Local', 1896, 'The Red Devils', 'med', 'med', 'Professional', 'Okay', 'Okay', '5,996 all-seater', 4, 3, 'FA Cup | Carabao Cup', 'AFC Wimbledon', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-l2-cre', 'England', 'EFL League Two', 4, 'Crewe Alexandra', 'CRE', 60, 650000, 'Gresty Road', '#DC2626', '#F8FAFC', '#111827', 'Top half', 'Predicted to finish 8th', 'Crewe', 'Regional', 1877, 'The Railwaymen', 'med', 'med', 'Professional', 'Okay', 'Okay', '10,153 all-seater', 5, 6, 'FA Cup | Carabao Cup', 'Port Vale', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-l2-exe', 'England', 'EFL League Two', 4, 'Exeter City', 'EXE', 60, 700000, 'St James Park', '#DC2626', '#F8FAFC', '#111827', 'Top half', 'Predicted to finish 9th', 'Exeter', 'Regional', 1901, 'The Grecians', 'high', 'high', 'Professional', 'Fan-owned', 'Okay', '8,219 all-seater', 4, 5, 'FA Cup | Carabao Cup', 'Plymouth Argyle', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-l2-fle', 'England', 'EFL League Two', 4, 'Fleetwood Town', 'FLE', 59, 600000, 'Highbury Stadium', '#DC2626', '#F8FAFC', '#111827', 'Mid-table', 'Predicted to finish 13th', 'Fleetwood', 'Local', 1908, 'The Cod Army', 'med', 'med', 'Professional', 'Okay', 'Okay', '5,327 all-seater', 5, 4, 'FA Cup | Carabao Cup', 'Blackpool, Morecambe', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-l2-gil', 'England', 'EFL League Two', 4, 'Gillingham', 'GIL', 60, 700000, 'Priestfield Stadium', '#2563EB', '#F8FAFC', '#111827', 'Top half', 'Predicted to finish 7th', 'Gillingham', 'Regional', 1893, 'The Gills', 'med', 'med', 'Professional', 'Okay', 'Okay', '11,582 all-seater', 4, 4, 'FA Cup | Carabao Cup', 'Swindon Town', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-l2-gri', 'England', 'EFL League Two', 4, 'Grimsby Town', 'GRI', 58, 500000, 'Blundell Park', '#111827', '#F8FAFC', '#DC2626', 'Mid-table', 'Predicted to finish 16th', 'Cleethorpes', 'Local', 1878, 'The Mariners', 'med', 'high', 'Professional', 'Okay', 'Okay', '9,052 all-seater', 4, 4, 'FA Cup | Carabao Cup', 'Lincoln City, Scunthorpe United', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-l2-new', 'England', 'EFL League Two', 4, 'Newport County', 'NEW', 58, 450000, 'Rodney Parade', '#F59E0B', '#111827', '#F8FAFC', 'Avoid relegation', 'Predicted to finish 21st', 'Newport', 'Local', 1912, 'The Exiles', 'med', 'med', 'Professional', 'Okay', 'Okay', '7,850 all-seater', 4, 4, 'FA Cup | Carabao Cup', 'Cardiff City', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-l2-nor', 'England', 'EFL League Two', 4, 'Northampton Town', 'NOR', 60, 650000, 'Sixfields Stadium', '#7C2D12', '#F8FAFC', '#111827', 'Mid-table', 'Predicted to finish 11th', 'Northampton (Sixfields)', 'Regional', 1897, 'The Cobblers', 'med', 'med', 'Professional', 'Okay', 'Okay', '8,203 all-seater', 4, 4, 'FA Cup | Carabao Cup', 'Peterborough United', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-l2-old', 'England', 'EFL League Two', 4, 'Oldham Athletic', 'OLD', 59, 600000, 'Boundary Park', '#2563EB', '#F8FAFC', '#111827', 'Mid-table', 'Predicted to finish 12th', 'Oldham', 'Regional', 1895, 'The Latics', 'med', 'high', 'Professional', 'Okay', 'Okay', '13,513 all-seater', 4, 4, 'FA Cup | Carabao Cup', 'Rochdale', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-l2-pva', 'England', 'EFL League Two', 4, 'Port Vale', 'PVA', 61, 800000, 'Vale Park', '#F8FAFC', '#111827', '#F59E0B', 'Automatic Promotion', 'Predicted to finish 2nd', 'Stoke-on-Trent (Burslem)', 'Regional', 1876, 'The Valiants', 'med', 'med', 'Professional', 'Okay', 'Okay', '15,695 all-seater', 5, 4, 'FA Cup | Carabao Cup', 'Stoke City, Crewe Alexandra', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-l2-roc', 'England', 'EFL League Two', 4, 'Rochdale', 'ROC', 58, 450000, 'Spotland Stadium', '#2563EB', '#111827', '#F8FAFC', 'Avoid relegation', 'Predicted to finish 18th', 'Rochdale', 'Local', 1907, 'The Dale', 'med', 'med', 'Professional', 'Okay', 'Okay', '10,249 all-seater', 4, 4, 'FA Cup | Carabao Cup', 'Oldham Athletic, Bury', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-l2-rot', 'England', 'EFL League Two', 4, 'Rotherham United', 'ROT', 62, 950000, 'New York Stadium', '#DC2626', '#F8FAFC', '#111827', 'Automatic Promotion', 'Predicted to finish 1st', 'Rotherham', 'Regional', 1925, 'The Millers', 'high', 'med', 'Professional', 'Okay', 'Secure', '12,021 all-seater', 5, 4, 'FA Cup | Carabao Cup', 'Doncaster Rovers, Barnsley', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-l2-sal', 'England', 'EFL League Two', 4, 'Salford City', 'SAL', 60, 750000, 'Moor Lane', '#DC2626', '#F8FAFC', '#111827', 'Top half', 'Predicted to finish 10th', 'Salford', 'Regional', 1940, 'The Ammies', 'med', 'low', 'Professional', 'Okay', 'Okay', '5,108 all-seater', 4, 4, 'FA Cup | Carabao Cup', 'Oldham Athletic', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-l2-shr', 'England', 'EFL League Two', 4, 'Shrewsbury Town', 'SHR', 60, 650000, 'New Meadow', '#2563EB', '#FACC15', '#F8FAFC', 'Mid-table', 'Predicted to finish 15th', 'Shrewsbury', 'Regional', 1886, 'Salop', 'med', 'med', 'Professional', 'Okay', 'Okay', '9,875 all-seater', 4, 4, 'FA Cup | Carabao Cup', 'Wrexham', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-l2-swi', 'England', 'EFL League Two', 4, 'Swindon Town', 'SWI', 60, 700000, 'County Ground', '#DC2626', '#F8FAFC', '#111827', 'Playoffs', 'Predicted to finish 4th', 'Swindon', 'Regional', 1879, 'The Robins', 'med', 'high', 'Professional', 'Okay', 'Okay', '15,728 all-seater', 4, 4, 'FA Cup | Carabao Cup', 'Oxford United', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-l2-tra', 'England', 'EFL League Two', 4, 'Tranmere Rovers', 'TRA', 59, 550000, 'Prenton Park', '#F8FAFC', '#2563EB', '#111827', 'Mid-table', 'Predicted to finish 14th', 'Birkenhead (Prenton)', 'Regional', 1884, 'Super White Army', 'med', 'high', 'Professional', 'Okay', 'Okay', '16,789 all-seater', 4, 4, 'FA Cup | Carabao Cup', 'Wrexham', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-l2-wal', 'England', 'EFL League Two', 4, 'Walsall', 'WAL', 61, 800000, 'Bescot Stadium', '#DC2626', '#F8FAFC', '#111827', 'Automatic Promotion', 'Predicted to finish 3rd', 'Walsall (Bescot)', 'Regional', 1888, 'The Saddlers', 'med', 'med', 'Professional', 'Okay', 'Okay', '11,300 all-seater', 4, 5, 'FA Cup | Carabao Cup', 'Shrewsbury Town', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-l2-yor', 'England', 'EFL League Two', 4, 'York City', 'YOR', 57, 450000, 'York Community Stadium', '#DC2626', '#1E3A8A', '#F8FAFC', 'Avoid relegation', 'Predicted to finish 23rd', 'York', 'Local', 1922, 'The Minstermen', 'med', 'med', 'Professional', 'Okay', 'Okay', '8,500 all-seater', 4, 4, 'FA Cup | Carabao Cup', 'Harrogate Town', 'The club has been allocated a maximum of 1 ESC slot for this season.');

-- ============================================================
-- Seed Data: England - National League
-- Source: databases/team/england/national_league/national_league.sql
-- ============================================================

INSERT INTO tb_league (id, country, league, tier, club_name, shortname, ovr, transfer_budget, stadium_name, kit_home_style, kit_away_style, kit_third_style, board_expectation, prediction, based_city, reputation_label, founded, nickname, board_culture, supporter_culture, club_status, owner_status, finances, stadium_capacity, training_facilities, youth_facilities, cup_competitions, notable_rivals, transfer_policy) VALUES
('eng-nl-bor', 'England', 'National League', 5, 'Boreham Wood', 'BOR', 57, 450000, 'Meadow Park', '#DC2626', '#F8FAFC', '#111827', 'Playoffs', 'Predicted to finish 7th', 'Borehamwood', 'Regional', 1948, 'The Wood', 'med', 'med', 'Professional', 'Ambitious', 'Okay', '4,500 all-seater', 4, 4, 'FA Cup', 'Barnet, Wealdstone', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nl-sou', 'England', 'National League', 5, 'Southend United', 'SOU', 58, 550000, 'Roots Hall', '#0057B8', '#F8FAFC', '#DC2626', 'Playoffs', 'Predicted to finish 4th', 'Southend-on-Sea', 'National', 1906, 'The Shrimpers', 'high', 'high', 'Professional', 'Ambitious', 'Secure', '12,392 all-seater', 5, 5, 'FA Cup', 'Colchester United, Dagenham & Redbridge', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nl-car', 'England', 'National League', 5, 'Carlisle United', 'CAR', 60, 750000, 'Brunton Park', '#DC2626', '#F8FAFC', '#1E3A8A', 'Automatic Promotion', 'Predicted to finish 1st', 'Carlisle', 'National', 1904, 'The Cumbrians', 'high', 'high', 'Professional', 'Ambitious', 'Secure', '18,202 all-seater', 6, 6, 'FA Cup', 'Barrow, Workington', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nl-yeo', 'England', 'National League', 5, 'Yeovil Town', 'YEO', 56, 400000, 'Huish Park', '#16823B', '#F8FAFC', '#FACC15', 'Playoffs', 'Predicted to finish 6th', 'Yeovil', 'Regional', 1895, 'The Glovers', 'med', 'high', 'Professional', 'Ambitious', 'Okay', '9,565 all-seater', 4, 4, 'FA Cup', 'Weymouth, Taunton Town', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nl-hgt', 'England', 'National League', 5, 'Harrogate Town', 'HGT', 55, 350000, 'The Exercise Stadium', '#FACC15', '#111827', '#DC2626', 'Mid-table', 'Predicted to finish 12th', 'Harrogate', 'Regional', 1914, 'The Sulphurites', 'med', 'med', 'Professional', 'Ambitious', 'Okay', '5,000 all-seater', 4, 4, 'FA Cup', 'York City', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nl-wor', 'England', 'National League', 5, 'Worthing F.C.', 'WOR', 53, 200000, 'Woodside Road', '#DC2626', '#F8FAFC', '#111827', 'Avoid relegation', 'Predicted to finish 21st', 'Worthing', 'Local', 1886, 'The Rebels', 'med', 'med', 'Semi-professional', 'Community-owned', 'Okay', '4,000 all-seater', 3, 3, 'FA Cup', 'Eastbourne Borough, Dorking Wanderers', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nl-fyl', 'England', 'National League', 5, 'AFC Fylde', 'FYD', 55, 350000, 'Mill Farm', '#F8FAFC', '#DC2626', '#111827', 'Playoffs', 'Predicted to finish 8th', 'Wesham', 'Regional', 1988, 'The Coasters', 'med', 'med', 'Professional', 'Ambitious', 'Okay', '6,000 all-seater', 4, 4, 'FA Cup', 'Blackpool, Barrow', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nl-alt', 'England', 'National League', 5, 'Altrincham', 'ALT', 56, 400000, 'J Davidson Stadium', '#DC2626', '#F8FAFC', '#111827', 'Top half', 'Predicted to finish 9th', 'Altrincham', 'Regional', 1891, 'The Robins', 'med', 'high', 'Professional', 'Ambitious', 'Okay', '6,085 all-seater', 4, 4, 'FA Cup', 'Macclesfield, Stockport County', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nl-hal', 'England', 'National League', 5, 'Halifax Town', 'HAL', 56, 380000, 'The Shay', '#2563EB', '#F8FAFC', '#DC2626', 'Top half', 'Predicted to finish 10th', 'Halifax', 'Regional', 1911, 'The Shaymen', 'med', 'high', 'Professional', 'Ambitious', 'Okay', '14,061 all-seater', 4, 4, 'FA Cup', 'Bradford City, Huddersfield Town', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nl-bar', 'England', 'National League', 5, 'Barrow', 'BAR', 59, 650000, 'Holker Street', '#1E3A8A', '#F8FAFC', '#DC2626', 'Automatic Promotion', 'Predicted to finish 2nd', 'Barrow-in-Furness', 'National', 1901, 'The Bluebirds', 'high', 'high', 'Professional', 'Ambitious', 'Secure', '6,500 all-seater', 5, 5, 'FA Cup', 'Carlisle United, Workington', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nl-wok', 'England', 'National League', 5, 'Woking', 'WOK', 56, 450000, 'Kingfield Stadium', '#DC2626', '#F8FAFC', '#111827', 'Top half', 'Predicted to finish 11th', 'Woking', 'Regional', 1889, 'The Cards', 'med', 'high', 'Professional', 'Ambitious', 'Okay', '6,036 all-seater', 4, 4, 'FA Cup', 'Aldershot Town, Dorking Wanderers', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nl-eas', 'England', 'National League', 5, 'Eastleigh', 'EAS', 54, 280000, 'Silverlake Stadium', '#2563EB', '#F8FAFC', '#FACC15', 'Mid-table', 'Predicted to finish 15th', 'Eastleigh', 'Regional', 1946, 'The Spitfires', 'med', 'med', 'Professional', 'Ambitious', 'Okay', '5,192 all-seater', 4, 3, 'FA Cup', 'Havant & Waterlooville, Southend United', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nl-fgr', 'England', 'National League', 5, 'Forest Green Rovers', 'FGR', 58, 600000, 'The New Lawn', '#16823B', '#F8FAFC', '#111827', 'Playoffs', 'Predicted to finish 5th', 'Nailsworth', 'National', 1889, 'The Green', 'high', 'high', 'Professional', 'Sustainability-focused', 'Secure', '5,147 all-seater', 5, 5, 'FA Cup', 'Cheltenham Town, Gloucester City', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nl-htl', 'England', 'National League', 5, 'Hartlepool United', 'HRT', 56, 400000, 'Victoria Park', '#1E3A8A', '#F8FAFC', '#DC2626', 'Top half', 'Predicted to finish 13th', 'Hartlepool', 'Regional', 1908, 'The Pools', 'med', 'high', 'Professional', 'Ambitious', 'Okay', '7,858 all-seater', 4, 4, 'FA Cup', 'Darlington, Gateshead', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nl-ald', 'England', 'National League', 5, 'Aldershot Town', 'ALD', 55, 350000, 'Recreation Ground', '#DC2626', '#1E3A8A', '#F8FAFC', 'Mid-table', 'Predicted to finish 16th', 'Aldershot', 'Regional', 1992, 'The Shots', 'med', 'high', 'Professional', 'Ambitious', 'Okay', '7,100 all-seater', 4, 4, 'FA Cup', 'Woking, Farnborough', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nl-kid', 'England', 'National League', 5, 'Kidderminster Harriers', 'KID', 53, 280000, 'Aggborough', '#DC2626', '#F8FAFC', '#111827', 'Avoid relegation', 'Predicted to finish 22nd', 'Kidderminster', 'Local', 1886, 'The Harriers', 'med', 'med', 'Semi-professional', 'Community-owned', 'Okay', '6,238 all-seater', 3, 3, 'FA Cup', 'Hereford, Worcester City', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nl-sut', 'England', 'National League', 5, 'Sutton United', 'SUT', 57, 450000, 'VBS Community Stadium', '#FACC15', '#DC2626', '#111827', 'Playoffs', 'Predicted to finish 3rd', 'Sutton', 'Regional', 1898, 'The U''s', 'med', 'high', 'Professional', 'Ambitious', 'Okay', '5,013 all-seater', 4, 4, 'FA Cup', 'AFC Wimbledon, Bromley', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nl-hor', 'England', 'National League', 5, 'Hornchurch F.C.', 'HOR', 51, 180000, 'Hornchurch Stadium', '#DC2626', '#F8FAFC', '#111827', 'Avoid relegation', 'Predicted to finish 24th', 'Hornchurch', 'Local', 1923, 'The Urchins', 'med', 'med', 'Semi-professional', 'Community-owned', 'Poor', '3,500 all-seater', 3, 3, 'FA Cup', 'Romford, Dagenham & Redbridge', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nl-wea', 'England', 'National League', 5, 'Wealdstone', 'WEA', 54, 300000, 'Grosvenor Vale', '#1E3A8A', '#F8FAFC', '#FACC15', 'Avoid relegation', 'Predicted to finish 20th', 'Ruislip', 'Local', 1899, 'The Stones', 'med', 'med', 'Semi-professional', 'Community-owned', 'Okay', '3,607 all-seater', 3, 3, 'FA Cup', 'Boreham Wood, Barnet', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nl-sol', 'England', 'National League', 5, 'Solihull Moors', 'SOL', 56, 450000, 'Damson Park', '#FACC15', '#111827', '#DC2626', 'Top half', 'Predicted to finish 14th', 'Solihull', 'Regional', 2007, 'The Moors', 'med', 'med', 'Professional', 'Ambitious', 'Okay', '5,500 all-seater', 4, 4, 'FA Cup', 'Birmingham City, Walsall', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nl-tam', 'England', 'National League', 5, 'Tamworth F.C.', 'TAM', 53, 250000, 'The Lamb Ground', '#DC2626', '#F8FAFC', '#111827', 'Avoid relegation', 'Predicted to finish 23rd', 'Tamworth', 'Local', 1933, 'The Lambs', 'med', 'med', 'Semi-professional', 'Community-owned', 'Okay', '4,000 all-seater', 3, 3, 'FA Cup', 'Nuneaton Borough, Solihull Moors', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nl-bos', 'England', 'National League', 5, 'Boston United', 'BOS', 55, 350000, 'The Jakemans Community Stadium', '#FACC15', '#111827', '#DC2626', 'Mid-table', 'Predicted to finish 17th', 'Boston', 'Regional', 1933, 'The Pilgrims', 'med', 'med', 'Professional', 'Ambitious', 'Okay', '5,000 all-seater', 4, 4, 'FA Cup', 'Lincoln City, Grimsby Town', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nl-scn', 'England', 'National League', 5, 'Scunthorpe United', 'SCU', 57, 450000, 'Glanford Park', '#1E3A8A', '#F8FAFC', '#DC2626', 'Top half', 'Predicted to finish 18th', 'Scunthorpe', 'Regional', 1899, 'The Iron', 'med', 'high', 'Professional', 'Ambitious', 'Okay', '9,088 all-seater', 4, 4, 'FA Cup', 'Grimsby Town, Lincoln City', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nl-gat', 'England', 'National League', 5, 'Gateshead', 'GAT', 55, 360000, 'Gateshead International Stadium', '#111827', '#F8FAFC', '#DC2626', 'Mid-table', 'Predicted to finish 19th', 'Gateshead', 'Regional', 1977, 'The Heed', 'med', 'high', 'Professional', 'Ambitious', 'Okay', '11,800 all-seater', 4, 4, 'FA Cup', 'Hartlepool United, Newcastle United', 'The club has been allocated a maximum of 1 ESC slot for this season.');

-- ============================================================
-- Seed Data: England - National League North
-- Source: databases/team/england/national_league_north/national_league_north.sql
-- ============================================================

INSERT INTO tb_league (id, country, league, tier, club_name, shortname, ovr, transfer_budget, stadium_name, kit_home_style, kit_away_style, kit_third_style, board_expectation, prediction, based_city, reputation_label, founded, nickname, board_culture, supporter_culture, club_status, owner_status, finances, stadium_capacity, training_facilities, youth_facilities, cup_competitions, notable_rivals, transfer_policy) VALUES
('eng-nln-sou', 'England', 'National League North', 6, 'South Shields', 'SSH', 53, 280000, '1st Cloud Arena', '#DC2626', '#F8FAFC', '#111827', 'Playoffs', 'Predicted to finish 5th', 'South Shields', 'Regional', 1974, 'The Mariners', 'med', 'high', 'Professional', 'Ambitious', 'Okay', '1,500 all-seater', 4, 4, 'FA Cup', 'Gateshead, Blyth Spartans', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nln-her', 'England', 'National League North', 6, 'Hereford FC', 'HER', 53, 300000, 'Edgar Street', '#111827', '#F8FAFC', '#FACC15', 'Playoffs', 'Predicted to finish 4th', 'Hereford', 'Regional', 2014, 'The Bulls', 'med', 'high', 'Professional', 'Supporter-owned', 'Okay', '4,913 all-seater', 4, 4, 'FA Cup', 'Worcester City, Kidderminster Harriers', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nln-che', 'England', 'National League North', 6, 'Chester FC', 'CHE', 54, 350000, 'Deva Stadium', '#1E3A8A', '#F8FAFC', '#DC2626', 'Playoffs', 'Predicted to finish 3rd', 'Chester', 'Regional', 2010, 'The Seals', 'med', 'high', 'Professional', 'Supporter-owned', 'Okay', '6,500 all-seater', 4, 4, 'FA Cup', 'Wrexham, Southport', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nln-hdn', 'England', 'National League North', 6, 'Hednesford Town', 'HED', 49, 150000, 'Keys Park', '#111827', '#F8FAFC', '#DC2626', 'Avoid relegation', 'Predicted to finish 20th', 'Hednesford', 'Local', 1880, 'The Pitmen', 'med', 'med', 'Semi-professional', 'Community-owned', 'Okay', '6,039 all-seater', 3, 3, 'FA Cup', 'Stafford Rangers, Tamworth', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nln-oxc', 'England', 'National League North', 6, 'Oxford City', 'OXC', 49, 160000, 'RAW Charging Stadium', '#FACC15', '#111827', '#1E3A8A', 'Mid-table', 'Predicted to finish 14th', 'Oxford', 'Local', 1882, 'The Hoops', 'med', 'med', 'Semi-professional', 'Community-owned', 'Okay', '3,000 all-seater', 3, 3, 'FA Cup', 'Oxford United, Banbury United', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nln-mac', 'England', 'National League North', 6, 'Macclesfield FC', 'MAC', 52, 250000, 'Leasing.com Stadium', '#111827', '#F8FAFC', '#FACC15', 'Top half', 'Predicted to finish 8th', 'Macclesfield', 'Regional', 2020, 'The Silkmen', 'med', 'high', 'Professional', 'Ambitious', 'Okay', '5,300 all-seater', 4, 4, 'FA Cup', 'Altrincham, Stockport County', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nln-mor', 'England', 'National League North', 6, 'Morecambe', 'MOR', 56, 450000, 'Mazuma Mobile Stadium', '#DC2626', '#F8FAFC', '#111827', 'Automatic Promotion', 'Predicted to finish 1st', 'Morecambe', 'National', 1920, 'The Shrimps', 'high', 'high', 'Professional', 'Ambitious', 'Secure', '6,476 all-seater', 5, 5, 'FA Cup', 'Lancaster City, AFC Fylde', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nln-tel', 'England', 'National League North', 6, 'AFC Telford United', 'TEL', 51, 220000, 'New Bucks Head', '#1E3A8A', '#F8FAFC', '#DC2626', 'Top half', 'Predicted to finish 10th', 'Telford', 'Regional', 2004, 'The Bucks', 'med', 'high', 'Professional', 'Ambitious', 'Okay', '6,300 all-seater', 4, 4, 'FA Cup', 'Shrewsbury Town, Hereford FC', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nln-klt', 'England', 'National League North', 6, 'Kings Lynn Town', 'KLT', 51, 200000, 'The Walks', '#FACC15', '#111827', '#1E3A8A', 'Mid-table', 'Predicted to finish 15th', 'King''s Lynn', 'Local', 2010, 'The Linnets', 'med', 'med', 'Professional', 'Ambitious', 'Okay', '5,000 all-seater', 3, 3, 'FA Cup', 'Boston United, Peterborough Sports', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nln-bux', 'England', 'National League North', 6, 'Buxton', 'BUX', 50, 180000, 'The Silverlands', '#1E3A8A', '#F8FAFC', '#FACC15', 'Mid-table', 'Predicted to finish 16th', 'Buxton', 'Local', 1877, 'The Bucks', 'med', 'med', 'Semi-professional', 'Community-owned', 'Okay', '4,000 all-seater', 3, 3, 'FA Cup', 'Matlock Town, Macclesfield FC', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nln-wor', 'England', 'National League North', 6, 'Worksop', 'WKS', 50, 180000, 'The Windsor Foodservice Stadium', '#DC2626', '#F8FAFC', '#111827', 'Mid-table', 'Predicted to finish 17th', 'Worksop', 'Local', 1861, 'The Tigers', 'med', 'med', 'Semi-professional', 'Community-owned', 'Okay', '2,000 all-seater', 3, 3, 'FA Cup', 'Chesterfield, Gainsborough Trinity', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nln-mar', 'England', 'National League North', 6, 'Marine', 'MAR', 51, 190000, 'Rossett Park', '#F8FAFC', '#1E3A8A', '#FACC15', 'Mid-table', 'Predicted to finish 13th', 'Crosby', 'Local', 1894, 'The Mariners', 'med', 'high', 'Semi-professional', 'Community-owned', 'Okay', '3,185 all-seater', 3, 3, 'FA Cup', 'Southport, Bootle', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nln-cho', 'England', 'National League North', 6, 'Chorley', 'CHO', 52, 240000, 'Victory Park', '#111827', '#F8FAFC', '#DC2626', 'Top half', 'Predicted to finish 9th', 'Chorley', 'Regional', 1883, 'The Magpies', 'med', 'high', 'Professional', 'Ambitious', 'Okay', '4,300 all-seater', 4, 4, 'FA Cup', 'Southport, Lancaster City', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nln-spa', 'England', 'National League North', 6, 'Spalding United', 'SPU', 49, 150000, 'Sir Halley Stewart Field', '#FACC15', '#111827', '#DC2626', 'Avoid relegation', 'Predicted to finish 21st', 'Spalding', 'Local', 1905, 'The Tulips', 'med', 'med', 'Semi-professional', 'Community-owned', 'Okay', '2,000 all-seater', 3, 3, 'FA Cup', 'Boston United, Peterborough Sports', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nln-brc', 'England', 'National League North', 6, 'Brackley Town', 'BRC', 53, 300000, 'St James Park', '#DC2626', '#F8FAFC', '#111827', 'Playoffs', 'Predicted to finish 6th', 'Brackley', 'Regional', 1890, 'The Saints', 'med', 'high', 'Professional', 'Ambitious', 'Okay', '3,500 all-seater', 4, 4, 'FA Cup', 'Banbury United, Kettering Town', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nln-sca', 'England', 'National League North', 6, 'Scarborough Athletic', 'SCA', 51, 200000, 'Scarborough Sports Village', '#DC2626', '#F8FAFC', '#111827', 'Top half', 'Predicted to finish 11th', 'Scarborough', 'Regional', 2007, 'The Seadogs', 'med', 'high', 'Professional', 'Ambitious', 'Okay', '2,000 all-seater', 3, 3, 'FA Cup', 'York City, Whitby Town', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nln-bed', 'England', 'National League North', 6, 'Bedford Town', 'BED', 50, 180000, 'The Eyrie', '#F8FAFC', '#DC2626', '#111827', 'Mid-table', 'Predicted to finish 18th', 'Bedford', 'Local', 1908, 'The Eagles', 'med', 'med', 'Semi-professional', 'Community-owned', 'Okay', '3,000 all-seater', 3, 3, 'FA Cup', 'Luton Town, Kettering Town', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nln-har', 'England', 'National League North', 6, 'Harborough Town', 'HAT', 49, 160000, 'Bowden Park', '#E9D900', '#111827', '#DC2626', 'Avoid relegation', 'Predicted to finish 22nd', 'Market Harborough', 'Local', 1948, 'The Bees', 'med', 'med', 'Semi-professional', 'Community-owned', 'Okay', '2,000 all-seater', 3, 3, 'FA Cup', 'Kettering Town, Corby Town', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nln-mer', 'England', 'National League North', 6, 'Merthyr Town', 'MER', 52, 250000, 'Penydarren Park', '#111827', '#F8FAFC', '#DC2626', 'Top half', 'Predicted to finish 7th', 'Merthyr Tydfil', 'Regional', 2010, 'The Martyrs', 'med', 'high', 'Professional', 'Ambitious', 'Okay', '4,500 all-seater', 4, 4, 'FA Cup', 'Newport County, Hereford FC', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nln-heb', 'England', 'National League North', 6, 'Hebburn Town', 'HEB', 49, 150000, 'The Energy Check Sports Ground', '#FACC15', '#111827', '#DC2626', 'Avoid relegation', 'Predicted to finish 23rd', 'Hebburn', 'Local', 1912, 'The Hornets', 'med', 'med', 'Semi-professional', 'Community-owned', 'Okay', '2,000 all-seater', 3, 3, 'FA Cup', 'South Shields, Gateshead', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nln-rad', 'England', 'National League North', 6, 'Radcliffe', 'RAD', 50, 190000, 'Neuven Stadium', '#111827', '#F8FAFC', '#DC2626', 'Mid-table', 'Predicted to finish 19th', 'Radcliffe', 'Local', 1949, 'The Boro', 'med', 'med', 'Semi-professional', 'Community-owned', 'Okay', '3,000 all-seater', 3, 3, 'FA Cup', 'Bury, Salford City', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nln-dar', 'England', 'National League North', 6, 'Darlington', 'DAR', 53, 300000, 'Blackwell Meadows', '#111827', '#F8FAFC', '#DC2626', 'Playoffs', 'Predicted to finish 2nd', 'Darlington', 'Regional', 1883, 'The Quakers', 'med', 'high', 'Professional', 'Supporter-owned', 'Okay', '3,000 all-seater', 4, 4, 'FA Cup', 'Hartlepool United, Gateshead', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nln-spt', 'England', 'National League North', 6, 'Southport', 'SPT', 51, 220000, 'Haig Avenue', '#FACC15', '#111827', '#1E3A8A', 'Top half', 'Predicted to finish 12th', 'Southport', 'Regional', 1881, 'The Sandgrounders', 'med', 'high', 'Professional', 'Ambitious', 'Okay', '6,008 all-seater', 3, 3, 'FA Cup', 'Chester FC, Marine', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nln-spe', 'England', 'National League North', 6, 'Spennymoor Town', 'SPN', 52, 250000, 'The Brewery Field', '#1E3A8A', '#F8FAFC', '#DC2626', 'Top half', 'Predicted to finish 8th', 'Spennymoor', 'Regional', 2005, 'The Moors', 'med', 'high', 'Professional', 'Ambitious', 'Okay', '4,000 all-seater', 4, 4, 'FA Cup', 'Darlington, Hartlepool United', 'The club has been allocated a maximum of 1 ESC slot for this season.');

-- ============================================================
-- Seed Data: England - National League South
-- Source: databases/team/england/national_league_south/national_league_south.sql
-- ============================================================

INSERT INTO tb_league (id, country, league, tier, club_name, shortname, ovr, transfer_budget, stadium_name, kit_home_style, kit_away_style, kit_third_style, board_expectation, prediction, based_city, reputation_label, founded, nickname, board_culture, supporter_culture, club_status, owner_status, finances, stadium_capacity, training_facilities, youth_facilities, cup_competitions, notable_rivals, transfer_policy) VALUES
('eng-nls-ebf', 'England', 'National League South', 6, 'Ebbsfleet United', 'EBF', 58, 650000, 'Stonebridge Road', '#1E3A8A', '#F8FAFC', '#DC2626', 'Automatic Promotion', 'Predicted to finish 1st', 'Northfleet', 'National', 1946, 'The Fleet', 'high', 'high', 'Professional', 'Ambitious', 'Secure', '4,769 all-seater', 5, 5, 'FA Cup', 'Maidstone United, Dartford', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nls-tru', 'England', 'National League South', 6, 'Truro City F.C.', 'TRU', 57, 600000, 'Truro City Stadium', '#1E3A8A', '#F8FAFC', '#FACC15', 'Automatic Promotion', 'Predicted to finish 2nd', 'Truro', 'National', 1889, 'The Tinners', 'high', 'high', 'Professional', 'Ambitious', 'Secure', '3,000 all-seater', 5, 5, 'FA Cup', 'Plymouth Parkway, Torquay United', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nls-mai', 'England', 'National League South', 6, 'Maidstone United', 'MAI', 56, 500000, 'Gallagher Stadium', '#FACC15', '#111827', '#DC2626', 'Playoffs', 'Predicted to finish 3rd', 'Maidstone', 'Regional', 1992, 'The Stones', 'med', 'high', 'Professional', 'Ambitious', 'Okay', '4,200 all-seater', 4, 4, 'FA Cup', 'Ebbsfleet United, Dover Athletic', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nls-dor', 'England', 'National League South', 6, 'Dorking Wanderers F.C.', 'DOR', 56, 480000, 'Meadowbank Stadium', '#DC2626', '#F8FAFC', '#1E3A8A', 'Playoffs', 'Predicted to finish 4th', 'Dorking', 'Regional', 1999, 'The Wanderers', 'med', 'high', 'Professional', 'Ambitious', 'Okay', '3,000 all-seater', 4, 4, 'FA Cup', 'Maidstone United, Worthing', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nls-bil', 'England', 'National League South', 6, 'Billericay Town FC', 'BIL', 54, 380000, 'New Lodge', '#1E3A8A', '#F8FAFC', '#DC2626', 'Playoffs', 'Predicted to finish 5th', 'Billericay', 'Regional', 1880, 'The Blues', 'med', 'high', 'Professional', 'Ambitious', 'Okay', '3,500 all-seater', 4, 4, 'FA Cup', 'Chelmsford City, Braintree Town', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nls-far', 'England', 'National League South', 6, 'Farnham Town', 'FAR', 53, 350000, 'Memorial Ground', '#DC2626', '#F8FAFC', '#111827', 'Playoffs', 'Predicted to finish 6th', 'Farnham', 'Regional', 1906, 'The Town', 'med', 'high', 'Semi-professional', 'Ambitious', 'Okay', '2,500 all-seater', 4, 4, 'FA Cup', 'Dorking Wanderers, Woking', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nls-sal', 'England', 'National League South', 6, 'Salisbury', 'SAL', 52, 300000, 'Raymond McEnhill Stadium', '#F8FAFC', '#DC2626', '#111827', 'Playoffs', 'Predicted to finish 7th', 'Salisbury', 'Regional', 2014, 'The Whites', 'med', 'high', 'Professional', 'Community-owned', 'Okay', '5,000 all-seater', 4, 4, 'FA Cup', 'Weymouth, Torquay United', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nls-ton', 'England', 'National League South', 6, 'Tonbridge Angels', 'TON', 53, 340000, 'Longmead Stadium', '#1E3A8A', '#F8FAFC', '#DC2626', 'Playoffs', 'Predicted to finish 8th', 'Tonbridge', 'Regional', 1947, 'The Angels', 'med', 'high', 'Semi-professional', 'Ambitious', 'Okay', '3,000 all-seater', 4, 4, 'FA Cup', 'Maidstone United, Dover Athletic', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nls-che', 'England', 'National League South', 6, 'Chelmsford City', 'CHE', 53, 350000, 'Melbourne Stadium', '#DC2626', '#F8FAFC', '#111827', 'Playoffs', 'Predicted to finish 9th', 'Chelmsford', 'Regional', 1938, 'The Clarets', 'med', 'high', 'Professional', 'Ambitious', 'Okay', '3,000 all-seater', 4, 4, 'FA Cup', 'Billericay Town, Braintree Town', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nls-dov', 'England', 'National League South', 6, 'Dover Athletic', 'DOV', 52, 300000, 'Crabble Athletic Ground', '#F8FAFC', '#DC2626', '#111827', 'Playoffs', 'Predicted to finish 10th', 'Dover', 'Regional', 1894, 'The Whites', 'med', 'high', 'Semi-professional', 'Ambitious', 'Okay', '5,745 all-seater', 4, 4, 'FA Cup', 'Maidstone United, Folkestone Invicta', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nls-dag', 'England', 'National League South', 6, 'Dag & Red', 'DAG', 52, 300000, 'Victoria Road', '#DC2626', '#F8FAFC', '#1E3A8A', 'Playoffs', 'Predicted to finish 11th', 'Dagenham', 'Regional', 1992, 'The Daggers', 'med', 'high', 'Professional', 'Ambitious', 'Okay', '6,078 all-seater', 4, 4, 'FA Cup', 'Billericay Town, Chelmsford City', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nls-tor', 'England', 'National League South', 6, 'Torquay United', 'TOR', 52, 300000, 'Plainmoor', '#FACC15', '#111827', '#DC2626', 'Playoffs', 'Predicted to finish 12th', 'Torquay', 'Regional', 1899, 'The Gulls', 'med', 'high', 'Professional', 'Ambitious', 'Okay', '6,500 all-seater', 4, 4, 'FA Cup', 'Truro City, Exeter City', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nls-wsm', 'England', 'National League South', 6, 'Weston-super-Mare', 'WSM', 51, 260000, 'Woodspring Stadium', '#1E3A8A', '#F8FAFC', '#DC2626', 'Mid-table', 'Predicted to finish 13th', 'Weston-super-Mare', 'Regional', 1887, 'The Seagulls', 'med', 'high', 'Professional', 'Ambitious', 'Okay', '3,500 all-seater', 4, 3, 'FA Cup', 'Bath City, Taunton Town', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nls-hor', 'England', 'National League South', 6, 'Horsham F.C.', 'HOR', 51, 250000, 'Camping World Community Stadium', '#DC2626', '#F8FAFC', '#111827', 'Mid-table', 'Predicted to finish 14th', 'Horsham', 'Regional', 1881, 'The Hornets', 'med', 'high', 'Semi-professional', 'Ambitious', 'Okay', '3,000 all-seater', 4, 3, 'FA Cup', 'Worthing, Maidstone United', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nls-tot', 'England', 'National League South', 6, 'A.F.C. Totton', 'TOT', 50, 200000, 'Snows Stadium', '#1E3A8A', '#F8FAFC', '#DC2626', 'Avoid relegation', 'Predicted to finish 15th', 'Totton', 'Local', 1886, 'The Stags', 'med', 'med', 'Semi-professional', 'Community-owned', 'Okay', '3,000 all-seater', 3, 3, 'FA Cup', 'Salisbury, Winchester City', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nls-bra', 'England', 'National League South', 6, 'Braintree Town', 'BRA', 50, 200000, 'Cressing Road', '#DC2626', '#F8FAFC', '#111827', 'Avoid relegation', 'Predicted to finish 16th', 'Braintree', 'Local', 1898, 'The Iron', 'med', 'med', 'Semi-professional', 'Ambitious', 'Okay', '4,222 all-seater', 3, 3, 'FA Cup', 'Chelmsford City, Billericay Town', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nls-fol', 'England', 'National League South', 6, 'Folkestone Invicta F.C.', 'FOL', 49, 180000, 'Cheriton Road', '#1E3A8A', '#F8FAFC', '#DC2626', 'Avoid relegation', 'Predicted to finish 17th', 'Folkestone', 'Local', 1936, 'The Invicta', 'med', 'med', 'Semi-professional', 'Community-owned', 'Okay', '4,000 all-seater', 3, 3, 'FA Cup', 'Dover Athletic, Maidstone United', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nls-fbo', 'England', 'National League South', 6, 'Farnborough FC', 'FBO', 49, 180000, 'Rushmoor Community Stadium', '#DC2626', '#F8FAFC', '#111827', 'Avoid relegation', 'Predicted to finish 18th', 'Farnborough', 'Local', 1967, 'The Yellows', 'med', 'med', 'Semi-professional', 'Community-owned', 'Okay', '4,100 all-seater', 3, 3, 'FA Cup', 'Aldershot Town, Woking', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nls-csu', 'England', 'National League South', 6, 'Chesham United', 'CSU', 49, 170000, 'The Meadow', '#1E3A8A', '#F8FAFC', '#DC2626', 'Avoid relegation', 'Predicted to finish 19th', 'Chesham', 'Local', 1917, 'The Generals', 'med', 'med', 'Semi-professional', 'Community-owned', 'Okay', '3,000 all-seater', 3, 3, 'FA Cup', 'Hemel Hempstead Town, Slough Town', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nls-hem', 'England', 'National League South', 6, 'Hemel FC', 'HEM', 48, 160000, 'Vauxhall Road', '#DC2626', '#F8FAFC', '#111827', 'Avoid relegation', 'Predicted to finish 20th', 'Hemel Hempstead', 'Local', 1885, 'The Tudors', 'med', 'med', 'Semi-professional', 'Community-owned', 'Okay', '3,152 all-seater', 3, 3, 'FA Cup', 'Chesham United, St Albans City', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nls-mdh', 'England', 'National League South', 6, 'Maidenhead United', 'MAU', 48, 150000, 'York Road', '#1E3A8A', '#F8FAFC', '#DC2626', 'Avoid relegation', 'Predicted to finish 21st', 'Maidenhead', 'Local', 1870, 'The Magpies', 'med', 'med', 'Semi-professional', 'Community-owned', 'Okay', '4,000 all-seater', 3, 3, 'FA Cup', 'Slough Town, Windsor & Eton', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nls-slo', 'England', 'National League South', 6, 'Slough Town', 'SLO', 48, 150000, 'Arbour Park', '#1E3A8A', '#F8FAFC', '#DC2626', 'Avoid relegation', 'Predicted to finish 22nd', 'Slough', 'Local', 1889, 'The Rebels', 'med', 'med', 'Semi-professional', 'Community-owned', 'Okay', '2,000 all-seater', 3, 3, 'FA Cup', 'Maidenhead United, Chesham United', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nls-wah', 'England', 'National League South', 6, 'Walton & Hersham', 'WAH', 47, 120000, 'Elmbridge Xcel Sports Hub', '#DC2626', '#F8FAFC', '#111827', 'Avoid relegation', 'Predicted to finish 23rd', 'Walton-on-Thames', 'Local', 1945, 'The Swans', 'med', 'med', 'Semi-professional', 'Community-owned', 'Okay', '2,500 all-seater', 3, 3, 'FA Cup', 'Woking, Dorking Wanderers', 'The club has been allocated a maximum of 1 ESC slot for this season.'),
('eng-nls-ham', 'England', 'National League South', 6, 'Hampton & Richmond Borough FC', 'HAM', 46, 100000, 'Beveree Stadium', '#DC2626', '#F8FAFC', '#111827', 'Avoid relegation', 'Predicted to finish 24th', 'Hampton', 'Local', 1921, 'The Beavers', 'med', 'med', 'Semi-professional', 'Community-owned', 'Okay', '3,500 all-seater', 3, 3, 'FA Cup', 'Walton & Hersham, Woking', 'The club has been allocated a maximum of 1 ESC slot for this season.');

-- ============================================================
-- Seed Data: Arsenal Players (eng-epl-ars)
-- Source: databases/players/players.sql
-- ============================================================

INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, primary_position, secondary_position, tertiary_position, age, ovr, pot, wage) VALUES
('ars-01', 'eng-epl-ars', 'David Raya', 'Spain', 'ESP', 'GK', NULL, NULL, 30, 86, 87, 130000),
('ars-02', 'eng-epl-ars', 'William Saliba', 'France', 'FRA', 'CB', 'LCB', 'RCB', 25, 88, 91, 210000),
('ars-03', 'eng-epl-ars', 'Cristhian Mosquera', 'Spain', 'ESP', 'RB', 'RWB', NULL, 22, 80, 87, 75000),
('ars-04', 'eng-epl-ars', 'Ben White', 'England', 'ENG', 'RB', 'CB', NULL, 28, 84, 85, 160000),
('ars-05', 'eng-epl-ars', 'Piero HincapiÃ©', 'Ecuador', 'ECU', 'CB', 'LB', NULL, 24, 83, 87, 120000),
('ars-06', 'eng-epl-ars', 'Gabriel MagalhÃ£es', 'Brazil', 'BRA', 'CB', 'LCB', 'RCB', 28, 87, 88, 180000),
('ars-07', 'eng-epl-ars', 'Bukayo Saka', 'England', 'ENG', 'RW', 'RM', 'LB', 25, 89, 92, 260000),
('ars-08', 'eng-epl-ars', 'Martin Ã˜degaard', 'Norway', 'NOR', 'CAM', 'CM', NULL, 27, 89, 90, 250000),
('ars-10', 'eng-epl-ars', 'Eberechi Eze', 'England', 'ENG', 'CAM', 'LW', 'CM', 28, 84, 85, 150000),
('ars-12', 'eng-epl-ars', 'JurriÃ«n Timber', 'Netherlands', 'NED', 'RB', 'LB', 'CB', 25, 84, 88, 145000),
('ars-13', 'eng-epl-ars', 'Kepa Arrizabalaga', 'Spain', 'ESP', 'GK', NULL, NULL, 31, 81, 81, 110000),
('ars-14', 'eng-epl-ars', 'Viktor GyÃ¶keres', 'Sweden', 'SWE', 'ST', 'LW', NULL, 28, 87, 88, 220000),
('ars-15', 'eng-epl-ars', 'Ezri Konsa', 'England', 'ENG', 'RB', 'RWB', NULL, 28, 83, 84, 130000),
('ars-17', 'eng-epl-ars', 'Christos Tzolis', 'Greece', 'GRE', 'RW', 'ST', NULL, 24, 79, 85, 70000),
('ars-20', 'eng-epl-ars', 'Noni Madueke', 'England', 'ENG', 'LW', 'RW', NULL, 24, 81, 86, 105000),
('ars-23', 'eng-epl-ars', 'Mikel Merino', 'Spain', 'ESP', 'CM', 'CDM', 'CAM', 30, 84, 84, 140000),
('ars-29', 'eng-epl-ars', 'Kai Havertz', 'Germany', 'GER', 'ST', 'CF', 'CAM', 27, 85, 86, 230000),
('ars-30', 'eng-epl-ars', 'Illan Meslier', 'France', 'FRA', 'GK', NULL, NULL, 26, 79, 83, 80000),
('ars-33', 'eng-epl-ars', 'Riccardo Calafiori', 'Italy', 'ITA', 'LB', 'CB', NULL, 24, 83, 88, 135000),
('ars-36', 'eng-epl-ars', 'MartÃ­n Zubimendi', 'Spain', 'ESP', 'CDM', 'CM', NULL, 27, 85, 87, 170000),
('ars-39', 'eng-epl-ars', 'Bruno GuimarÃ£es', 'Brazil', 'BRA', 'CM', 'CDM', NULL, 28, 87, 88, 210000),
('ars-41', 'eng-epl-ars', 'Declan Rice', 'England', 'ENG', 'CDM', 'CM', 'CB', 27, 88, 90, 250000),
('ars-49', 'eng-epl-ars', 'Myles Lewis-Skelly', 'England', 'ENG', 'LB', 'CM', 'CDM', 20, 79, 88, 65000);

-- ============================================================
-- Seed Data: Aston Villa (eng-epl-avl)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, primary_position, secondary_position, tertiary_position, age, ovr, pot, wage) VALUES
('avl-01', 'eng-epl-avl', 'Zion Suzuki', 'Japan', 'JPN', 'GK', NULL, NULL, 24, 79, 85, 65000),
('avl-02', 'eng-epl-avl', 'Matty Cash', 'Poland', 'POL', 'CB', 'LCB', 'RCB', 29, 80, 81, 95000),
('avl-03', 'eng-epl-avl', 'Victor LindelÃ¶f', 'Sweden', 'SWE', 'LB', 'LWB', NULL, 32, 79, 79, 100000),
('avl-04', 'eng-epl-avl', 'Taylor Harwood-Bellis', 'England', 'ENG', 'CB', 'LCB', 'RCB', 24, 78, 83, 60000),
('avl-05', 'eng-epl-avl', 'Tyrone Mings', 'England', 'ENG', 'LB', 'LWB', NULL, 33, 79, 79, 90000),
('avl-06', 'eng-epl-avl', 'Ross Barkley', 'England', 'ENG', 'CM', 'CAM', 'LM', 32, 78, 78, 85000),
('avl-07', 'eng-epl-avl', 'John McGinn', 'Scotland', 'SCO', 'CDM', 'CM', NULL, 31, 82, 82, 120000),
('avl-08', 'eng-epl-avl', 'Boubacar Kamara', 'France', 'FRA', 'CM', 'CAM', 'LM', 26, 83, 86, 130000),
('avl-10', 'eng-epl-avl', 'Emiliano BuendÃ­a', 'Argentina', 'ARG', 'CAM', 'CM', NULL, 29, 80, 81, 95000),
('avl-11', 'eng-epl-avl', 'Nicolas Jackson', 'Senegal', 'SEN', 'ST', 'LW', 'RW', 25, 82, 86, 125000),
('avl-13', 'eng-epl-avl', 'Matteo Ruggeri', 'Italy', 'ITA', 'RB', 'RWB', NULL, 24, 79, 84, 70000),
('avl-14', 'eng-epl-avl', 'Pau Torres', 'Spain', 'ESP', 'CB', 'LCB', 'RCB', 29, 83, 84, 135000),
('avl-17', 'eng-epl-avl', 'Alejandro Garnacho', 'Argentina', 'ARG', 'ST', NULL, NULL, 22, 83, 89, 130000),
('avl-18', 'eng-epl-avl', 'Tammy Abraham', 'England', 'ENG', 'LW', 'RW', NULL, 28, 80, 81, 110000),
('avl-19', 'eng-epl-avl', 'Ibrahim Mbaye', 'Senegal', 'SEN', 'ST', NULL, NULL, 18, 74, 85, 30000),
('avl-20', 'eng-epl-avl', 'J. Jimoh-Aloba', 'England', 'ENG', 'CM', 'CAM', 'LM', 20, 72, 82, 25000),
('avl-22', 'eng-epl-avl', 'Ian Maatsen', 'Netherlands', 'NED', 'CB', 'LCB', 'RCB', 24, 81, 86, 95000),
('avl-24', 'eng-epl-avl', 'Amadou Onana', 'Belgium', 'BEL', 'CAM', 'CM', NULL, 25, 83, 87, 135000),
('avl-26', 'eng-epl-avl', 'Lamare Bogarde', 'Netherlands', 'NED', 'CAM', 'CM', NULL, 22, 74, 81, 35000),
('avl-27', 'eng-epl-avl', 'Leon Goretzka', 'Germany', 'GER', 'CM', 'CDM', NULL, 31, 83, 83, 160000),
('avl-29', 'eng-epl-avl', 'Aaron Wan-Bissaka', 'DR Congo', 'COD', 'LB', 'LWB', NULL, 28, 80, 81, 95000),
('avl-35', 'eng-epl-avl', 'JoÃ£o Gomes', 'Brazil', 'BRA', 'CDM', 'CM', NULL, 25, 82, 86, 115000),
('avl-39', 'eng-epl-avl', 'Brian Madjo', 'England', 'ENG', 'LW', 'RW', NULL, 19, 71, 82, 20000),
('avl-40', 'eng-epl-avl', 'Marco Bizot', 'Netherlands', 'NED', 'GK', NULL, NULL, 35, 77, 77, 50000),
('avl-42', 'eng-epl-avl', 'James Wright', 'England', 'ENG', 'GK', NULL, NULL, 21, 70, 79, 18000),
('avl-44', 'eng-epl-avl', 'Johan Manzambi', 'Switzerland', 'SUI', 'CM', 'CAM', 'LM', 20, 73, 83, 28000),
('avl-47', 'eng-epl-avl', 'Alysson', 'Brazil', 'BRA', 'ST', 'LW', 'RW', 20, 74, 84, 32000),
('avl-48', 'eng-epl-avl', 'Modou KÃ©ba CissÃ©', 'Senegal', 'SEN', 'CB', 'RB', NULL, 20, 72, 82, 22000),
('avl-53', 'eng-epl-avl', 'George Hemmings', 'England', 'ENG', 'CM', 'CDM', NULL, 19, 70, 80, 18000);

-- ============================================================
-- Seed Data: Bournemouth (eng-epl-bou)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, primary_position, secondary_position, tertiary_position, age, ovr, pot, wage) VALUES
('bou-01', 'eng-epl-bou', 'ÄorÄ‘e PetroviÄ‡', 'Serbia', 'SRB', 'GK', NULL, NULL, 26, 80, 84, 75000),
('bou-02', 'eng-epl-bou', 'JuliÃ¡n Araujo', 'Mexico', 'MEX', 'LB', 'LWB', NULL, 25, 76, 81, 50000),
('bou-03', 'eng-epl-bou', 'Adrien Truffert', 'France', 'FRA', 'RB', 'RWB', NULL, 24, 79, 83, 70000),
('bou-04', 'eng-epl-bou', 'Lewis Cook', 'England', 'ENG', 'CAM', 'CM', NULL, 29, 78, 79, 75000),
('bou-05', 'eng-epl-bou', 'James Hill', 'England', 'ENG', 'RB', 'RWB', NULL, 24, 74, 79, 40000),
('bou-06', 'eng-epl-bou', 'Julio Soler', 'Argentina', 'ARG', 'CB', 'LCB', 'RCB', 21, 74, 83, 35000),
('bou-07', 'eng-epl-bou', 'David Brooks', 'Wales', 'WAL', 'CAM', 'CM', NULL, 29, 76, 77, 60000),
('bou-08', 'eng-epl-bou', 'Alex Scott', 'England', 'ENG', 'CAM', 'CM', NULL, 23, 78, 84, 65000),
('bou-09', 'eng-epl-bou', 'Evanilson', 'Brazil', 'BRA', 'LW', 'RW', NULL, 26, 81, 84, 95000),
('bou-10', 'eng-epl-bou', 'Ryan Christie', 'Scotland', 'SCO', 'CDM', 'CM', NULL, 31, 78, 78, 70000),
('bou-11', 'eng-epl-bou', 'Ben Gannon-Doak', 'Scotland', 'SCO', 'LW', 'RW', NULL, 20, 75, 84, 42000),
('bou-12', 'eng-epl-bou', 'Tyler Adams', 'United States', 'USA', 'CM', 'CAM', 'LM', 27, 79, 81, 80000),
('bou-14', 'eng-epl-bou', 'AntÃ³nio Silva', 'Portugal', 'POR', 'CB', 'LCB', 'RCB', 22, 82, 88, 105000),
('bou-15', 'eng-epl-bou', 'Adam Smith', 'England', 'ENG', 'LB', 'LWB', NULL, 35, 74, 74, 45000),
('bou-16', 'eng-epl-bou', 'Marcus Tavernier', 'England', 'ENG', 'CM', 'CDM', NULL, 27, 78, 80, 72000),
('bou-17', 'eng-epl-bou', 'Fraser Forster', 'England', 'ENG', 'GK', NULL, NULL, 38, 73, 73, 35000),
('bou-18', 'eng-epl-bou', 'BafodÃ© DiakitÃ©', 'France', 'FRA', 'LB', 'LWB', NULL, 25, 80, 84, 80000),
('bou-19', 'eng-epl-bou', 'Justin Kluivert', 'Netherlands', 'NED', 'ST', 'LW', 'RW', 27, 80, 82, 85000),
('bou-20', 'eng-epl-bou', 'Michele Di Gregorio', 'Italy', 'ITA', 'GK', NULL, NULL, 29, 82, 83, 95000),
('bou-21', 'eng-epl-bou', 'Amine Adli', 'Morocco', 'MAR', 'CM', 'CDM', NULL, 26, 79, 82, 75000),
('bou-22', 'eng-epl-bou', 'Eli Junior Kroupi', 'France', 'FRA', 'ST', 'LW', 'RW', 20, 76, 86, 45000),
('bou-24', 'eng-epl-bou', 'Juanlu SÃ¡nchez', 'Spain', 'ESP', 'RB', 'RWB', NULL, 23, 78, 84, 60000),
('bou-27', 'eng-epl-bou', 'Alex TÃ³th', 'Hungary', 'HUN', 'CAM', 'CM', NULL, 20, 73, 82, 30000),
('bou-28', 'eng-epl-bou', 'Max Aarons', 'England', 'ENG', 'LB', 'LWB', NULL, 26, 76, 79, 55000),
('bou-29', 'eng-epl-bou', 'Daniel Jebbison', 'Canada', 'CAN', 'ST', NULL, NULL, 23, 73, 80, 32000),
('bou-30', 'eng-epl-bou', 'Ãlvaro RodrÃ­guez', 'Uruguay', 'URU', 'LW', 'RW', NULL, 22, 74, 82, 38000),
('bou-37', 'eng-epl-bou', 'Rayan', 'Brazil', 'BRA', 'ST', 'LW', 'RW', 20, 75, 85, 40000),
('bou-44', 'eng-epl-bou', 'Veljko MilosavljeviÄ‡', 'Serbia', 'SRB', 'LB', 'LWB', NULL, 19, 72, 82, 24000);

-- ============================================================
-- Seed Data: Brentford (eng-epl-bre)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, primary_position, secondary_position, tertiary_position, age, ovr, pot, wage) VALUES
('bre-01', 'eng-epl-bre', 'CaoimhÃ­n Kelleher', 'Republic of Ireland', 'IRL', 'GK', NULL, NULL, 27, 81, 84, 85000),
('bre-02', 'eng-epl-bre', 'Aaron Hickey', 'Scotland', 'SCO', 'CB', 'LCB', 'RCB', 23, 78, 81, 65000),
('bre-03', 'eng-epl-bre', 'Rico Henry', 'Jamaica', 'JAM', 'LB', 'LWB', NULL, 29, 78, 79, 70000),
('bre-04', 'eng-epl-bre', 'Sepp van den Berg', 'Netherlands', 'NED', 'RB', 'RWB', NULL, 31, 81, 82, 89000),
('bre-06', 'eng-epl-bre', 'Yehor Yarmolyuk', 'Ukraine', 'UKR', 'CAM', 'CM', NULL, 22, 76, 84, 48000),
('bre-07', 'eng-epl-bre', 'Kevin Schade', 'Germany', 'GER', 'ST', 'LW', 'RW', 24, 78, 83, 70000),
('bre-08', 'eng-epl-bre', 'Mathias Jensen', 'Denmark', 'DEN', 'CM', 'CAM', 'LM', 30, 78, 78, 75000),
('bre-09', 'eng-epl-bre', 'Igor Thiago', 'Brazil', 'BRA', 'LW', 'RW', NULL, 25, 79, 83, 80000),
('bre-10', 'eng-epl-bre', 'Josh Dasilva', 'England', 'ENG', 'CDM', 'CM', NULL, 27, 75, 77, 55000),
('bre-11', 'eng-epl-bre', 'Dango Ouattara', 'Burkina Faso', 'BFA', 'RW', 'ST', NULL, 24, 79, 83, 75000),
('bre-12', 'eng-epl-bre', 'HÃ¡kon Valdimarsson', 'Iceland', 'ISL', 'GK', NULL, NULL, 24, 74, 80, 35000),
('bre-13', 'eng-epl-bre', 'Callum Wilson', 'England', 'ENG', 'ST', NULL, NULL, 34, 77, 77, 80000),
('bre-14', 'eng-epl-bre', 'FÃ¡bio Carvalho', 'Portugal', 'POR', 'CDM', 'CM', NULL, 24, 77, 82, 65000),
('bre-17', 'eng-epl-bre', 'Antoni Milambo', 'Netherlands', 'NED', 'CM', 'CAM', 'LM', 21, 76, 85, 45000),
('bre-18', 'eng-epl-bre', 'Mamadou SangarÃ©', 'Mali', 'MLI', 'CAM', 'CM', NULL, 24, 75, 81, 42000),
('bre-19', 'eng-epl-bre', 'Jaidon Anthony', 'England', 'ENG', 'ST', 'LW', 'RW', 26, 75, 77, 50000),
('bre-20', 'eng-epl-bre', 'Kristoffer Ajer', 'Norway', 'NOR', 'CB', 'RB', NULL, 28, 78, 79, 72000),
('bre-22', 'eng-epl-bre', 'Nathan Collins', 'Republic of Ireland', 'IRL', 'RB', 'RWB', NULL, 25, 80, 84, 85000),
('bre-23', 'eng-epl-bre', 'Keane Lewis-Potter', 'England', 'ENG', 'CDM', 'CM', NULL, 25, 77, 80, 60000),
('bre-24', 'eng-epl-bre', 'Mikkel Damsgaard', 'Denmark', 'DEN', 'CM', 'CAM', 'LM', 26, 80, 83, 85000),
('bre-25', 'eng-epl-bre', 'El Hadji Malick Diouf', 'Senegal', 'SEN', 'RB', 'RWB', NULL, 21, 77, 84, 50000),
('bre-27', 'eng-epl-bre', 'Vitaly Janelt', 'Germany', 'GER', 'CM', 'CAM', 'LM', 28, 78, 79, 72000),
('bre-31', 'eng-epl-bre', 'Ellery Balcombe', 'England', 'ENG', 'GK', NULL, NULL, 26, 70, 74, 22000),
('bre-33', 'eng-epl-bre', 'Michael Kayode', 'Italy', 'ITA', 'LB', 'LWB', NULL, 22, 78, 85, 58000),
('bre-36', 'eng-epl-bre', 'Kim Ji-soo', 'South Korea', 'KOR', 'LB', 'LWB', NULL, 21, 73, 81, 30000),
('bre-39', 'eng-epl-bre', 'Gustavo Nunes', 'Brazil', 'BRA', 'ST', 'LW', 'RW', 20, 74, 83, 35000),
('bre-44', 'eng-epl-bre', 'Jannik Schuster', 'Austria', 'AUT', 'CB', 'RB', NULL, 20, 71, 80, 22000),
('bre-47', 'eng-epl-bre', 'Kaye Furo', 'Belgium', 'BEL', 'LW', 'RW', NULL, 19, 70, 80, 18000),
('bre-48', 'eng-epl-bre', 'Benjamin Fredrick', 'Nigeria', 'NGA', 'CB', 'RB', NULL, 21, 71, 79, 20000);

-- ============================================================
-- Seed Data: Brighton & Hove Albion (eng-epl-bha)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, primary_position, secondary_position, tertiary_position, age, ovr, pot, wage) VALUES
('bha-01', 'eng-epl-bha', 'Bart Verbruggen', 'Netherlands', 'NED', 'GK', NULL, NULL, 24, 81, 86, 85000),
('bha-03', 'eng-epl-bha', 'Jaouen Hadjam', 'Algeria', 'ALG', 'LB', 'LWB', NULL, 23, 76, 81, 48000),
('bha-04', 'eng-epl-bha', 'Pascal Struijk', 'Netherlands', 'NED', 'CB', 'LCB', 'RCB', 27, 79, 81, 75000),
('bha-05', 'eng-epl-bha', 'Lewis Dunk', 'England', 'ENG', 'LB', 'LWB', NULL, 34, 79, 79, 95000),
('bha-07', 'eng-epl-bha', 'Kaoru Mitoma', 'Japan', 'JPN', 'CM', 'CAM', 'LM', 29, 82, 83, 120000),
('bha-08', 'eng-epl-bha', 'Jack Hinshelwood', 'England', 'ENG', 'CM', 'CAM', 'LM', 21, 77, 85, 55000),
('bha-09', 'eng-epl-bha', 'Stefanos Tzimas', 'Greece', 'GRE', 'LW', 'RW', NULL, 20, 76, 85, 45000),
('bha-10', 'eng-epl-bha', 'Georginio Rutter', 'France', 'FRA', 'LW', 'RW', NULL, 24, 80, 84, 90000),
('bha-11', 'eng-epl-bha', 'Yankuba Minteh', 'Gambia', 'GAM', 'CM', 'CAM', 'LM', 22, 79, 86, 70000),
('bha-12', 'eng-epl-bha', 'Promise David', 'Canada', 'CAN', 'LW', 'RW', NULL, 25, 76, 80, 48000),
('bha-13', 'eng-epl-bha', 'Pascal GroÃŸ', 'Germany', 'GER', 'CM', 'CAM', 'LM', 35, 79, 79, 85000),
('bha-14', 'eng-epl-bha', 'Chema AndrÃ©s', 'Spain', 'ESP', 'CDM', 'CM', NULL, 21, 74, 83, 35000),
('bha-15', 'eng-epl-bha', 'Ibrahim Osman', 'Ghana', 'GHA', 'CM', 'CDM', NULL, 21, 75, 83, 42000),
('bha-19', 'eng-epl-bha', 'Charalampos Kostoulas', 'Greece', 'GRE', 'ST', NULL, NULL, 19, 74, 85, 32000),
('bha-20', 'eng-epl-bha', 'Costinha', 'Portugal', 'POR', 'CB', 'LCB', 'RCB', 26, 77, 80, 58000),
('bha-21', 'eng-epl-bha', 'Olivier Boscagli', 'France', 'FRA', 'CB', 'RB', NULL, 28, 79, 80, 75000),
('bha-23', 'eng-epl-bha', 'Jason Steele', 'England', 'ENG', 'GK', NULL, NULL, 36, 74, 74, 40000),
('bha-24', 'eng-epl-bha', 'Ferdi KadÄ±oÄŸlu', 'Turkey', 'TUR', 'RB', 'RWB', NULL, 26, 80, 83, 85000),
('bha-25', 'eng-epl-bha', 'Diego GÃ³mez', 'Paraguay', 'PAR', 'CM', 'CDM', NULL, 23, 78, 84, 65000),
('bha-26', 'eng-epl-bha', 'Yasin Ayari', 'Sweden', 'SWE', 'CM', 'CAM', 'LM', 22, 76, 82, 50000),
('bha-27', 'eng-epl-bha', 'Mats Wieffer', 'Netherlands', 'NED', 'CB', 'LCB', 'RCB', 26, 80, 83, 85000),
('bha-28', 'eng-epl-bha', 'Evan Ferguson', 'Republic of Ireland', 'IRL', 'LW', 'RW', NULL, 21, 78, 85, 70000),
('bha-29', 'eng-epl-bha', 'Maxim De Cuyper', 'Belgium', 'BEL', 'RB', 'RWB', NULL, 25, 80, 84, 80000),
('bha-30', 'eng-epl-bha', 'Michael Svoboda', 'Austria', 'AUT', 'LB', 'LWB', NULL, 27, 75, 77, 45000),
('bha-33', 'eng-epl-bha', 'Matt O''Riley', 'Denmark', 'DEN', 'CDM', 'CM', NULL, 25, 80, 83, 85000),
('bha-35', 'eng-epl-bha', 'Malick YalcouyÃ©', 'Ivory Coast', 'CIV', 'CDM', 'CM', NULL, 20, 74, 84, 32000),
('bha-36', 'eng-epl-bha', 'Zadok Yohanna', 'Nigeria', 'NGA', 'CDM', 'CM', NULL, 20, 71, 80, 22000),
('bha-38', 'eng-epl-bha', 'Tom McGill', 'Canada', 'CAN', 'GK', NULL, NULL, 26, 70, 74, 20000),
('bha-39', 'eng-epl-bha', 'Femi Azeez', 'Nigeria', 'NGA', 'CM', 'CDM', NULL, 25, 74, 77, 38000),
('bha-44', 'eng-epl-bha', 'Luka VuÅ¡koviÄ‡', 'Croatia', 'CRO', 'CB', 'LCB', 'RCB', 19, 76, 87, 45000);

-- ============================================================
-- Seed Data: Chelsea (eng-epl-che)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, primary_position, secondary_position, tertiary_position, age, ovr, pot, wage) VALUES
('che-01', 'eng-epl-che', 'Emiliano MartÃ­nez', 'Argentina', 'ARG', 'GK', NULL, NULL, 34, 86, 86, 170000),
('che-02', 'eng-epl-che', 'Marco Palestra', 'Italy', 'ITA', 'CB', 'RB', NULL, 21, 76, 84, 50000),
('che-03', 'eng-epl-che', 'Wesley Fofana', 'France', 'FRA', 'CB', 'LCB', 'RCB', 25, 82, 86, 150000),
('che-04', 'eng-epl-che', 'ValentÃ­n Barco', 'Argentina', 'ARG', 'CM', 'CAM', 'LM', 22, 78, 85, 70000),
('che-05', 'eng-epl-che', 'Maxence Lacroix', 'France', 'FRA', 'CB', 'RB', NULL, 26, 81, 84, 115000),
('che-06', 'eng-epl-che', 'Levi Colwill', 'England', 'ENG', 'RB', 'RWB', NULL, 23, 83, 88, 140000),
('che-07', 'eng-epl-che', 'Pedro Neto', 'Portugal', 'POR', 'ST', NULL, NULL, 26, 83, 86, 150000),
('che-09', 'eng-epl-che', 'JoÃ£o Pedro', 'Brazil', 'BRA', 'LW', 'RW', NULL, 24, 82, 86, 130000),
('che-10', 'eng-epl-che', 'Cole Palmer', 'England', 'ENG', 'CAM', 'CF', 'RW', 24, 88, 92, 230000),
('che-11', 'eng-epl-che', 'Jamie Gittens', 'England', 'ENG', 'ST', 'LW', 'RW', 22, 81, 88, 110000),
('che-14', 'eng-epl-che', 'Jordan Henderson', 'England', 'ENG', 'CM', 'CAM', 'LM', 36, 77, 77, 90000),
('che-17', 'eng-epl-che', 'Morgan Rogers', 'England', 'ENG', 'CAM', 'CM', NULL, 24, 82, 87, 120000),
('che-18', 'eng-epl-che', 'Danny Welbeck', 'England', 'ENG', 'ST', NULL, NULL, 35, 77, 77, 75000),
('che-21', 'eng-epl-che', 'Jorrel Hato', 'Netherlands', 'NED', 'LB', 'LWB', NULL, 20, 80, 88, 90000),
('che-22', 'eng-epl-che', 'Emmanuel Emegha', 'Netherlands', 'NED', 'ST', 'LW', 'RW', 23, 78, 84, 70000),
('che-23', 'eng-epl-che', 'Geovany Quenda', 'Portugal', 'POR', 'ST', NULL, NULL, 19, 78, 88, 65000),
('che-24', 'eng-epl-che', 'Reece James', 'England', 'ENG', 'RB', 'RWB', 'CDM', 26, 84, 86, 200000),
('che-25', 'eng-epl-che', 'MoisÃ©s Caicedo', 'Ecuador', 'ECU', 'CDM', 'CM', 'RB', 24, 86, 89, 190000),
('che-27', 'eng-epl-che', 'Malo Gusto', 'France', 'FRA', 'CB', 'LCB', 'RCB', 23, 82, 86, 120000),
('che-28', 'eng-epl-che', 'Teddy Sharman-Lowe', 'England', 'ENG', 'GK', NULL, NULL, 23, 71, 78, 25000),
('che-29', 'eng-epl-che', 'Pep ChavarrÃ­a', 'Spain', 'ESP', 'CB', 'LCB', 'RCB', 28, 76, 77, 55000),
('che-30', 'eng-epl-che', 'AarÃ³n Anselmino', 'Argentina', 'ARG', 'RB', 'RWB', NULL, 21, 76, 85, 48000),
('che-31', 'eng-epl-che', 'Reggie Watson', 'England', 'ENG', 'CM', 'CDM', NULL, 19, 70, 81, 20000),
('che-32', 'eng-epl-che', 'Mahdi Nicoll-Jazuli', 'England', 'ENG', 'CM', 'CDM', NULL, 19, 69, 80, 18000),
('che-34', 'eng-epl-che', 'Josh Acheampong', 'England', 'ENG', 'CB', 'RB', NULL, 20, 75, 84, 42000),
('che-37', 'eng-epl-che', 'Olutayo Subuloye', 'England', 'ENG', 'RB', 'RWB', NULL, 19, 70, 80, 20000),
('che-39', 'eng-epl-che', 'Mike Penders', 'Belgium', 'BEL', 'GK', NULL, NULL, 21, 75, 85, 40000),
('che-41', 'eng-epl-che', 'EstÃªvÃ£o', 'Brazil', 'BRA', 'LW', 'RW', NULL, 19, 80, 90, 95000),
('che-44', 'eng-epl-che', 'Gabriel Slonina', 'United States', 'USA', 'GK', NULL, NULL, 22, 74, 82, 35000),
('che-45', 'eng-epl-che', 'RomÃ©o Lavia', 'Belgium', 'BEL', 'CAM', 'CM', NULL, 22, 80, 87, 110000);

-- ============================================================
-- Seed Data: Coventry City (eng-epl-cov)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, primary_position, secondary_position, tertiary_position, age, ovr, pot, wage) VALUES
('cov-02', 'eng-epl-cov', 'Ethan Pinnock', 'Jamaica', 'JAM', 'CB', 'LCB', 'RCB', 33, 76, 76, 55000),
('cov-03', 'eng-epl-cov', 'Jay Dasilva', 'Wales', 'WAL', 'CB', 'LCB', 'RCB', 28, 73, 74, 35000),
('cov-04', 'eng-epl-cov', 'Bobby Thomas', 'England', 'ENG', 'RB', 'RWB', NULL, 25, 75, 79, 42000),
('cov-05', 'eng-epl-cov', 'Jack Rudoni', 'England', 'ENG', 'CAM', 'CM', NULL, 25, 76, 80, 48000),
('cov-06', 'eng-epl-cov', 'Matt Grimes', 'England', 'ENG', 'CM', 'CDM', NULL, 31, 75, 75, 45000),
('cov-07', 'eng-epl-cov', 'Tatsuhiro Sakamoto', 'Japan', 'JPN', 'ST', NULL, NULL, 29, 75, 75, 42000),
('cov-08', 'eng-epl-cov', 'Caleb Yirenkyi', 'Ghana', 'GHA', 'CAM', 'CM', NULL, 20, 72, 81, 22000),
('cov-09', 'eng-epl-cov', 'Ellis Simms', 'England', 'ENG', 'RW', 'ST', NULL, 25, 75, 78, 45000),
('cov-10', 'eng-epl-cov', 'Ephron Mason-Clark', 'Jamaica', 'JAM', 'ST', 'LW', 'RW', 27, 74, 76, 38000),
('cov-11', 'eng-epl-cov', 'Haji Wright', 'United States', 'USA', 'ST', NULL, NULL, 28, 77, 78, 60000),
('cov-13', 'eng-epl-cov', 'Ben Wilson', 'England', 'ENG', 'GK', NULL, NULL, 34, 72, 72, 28000),
('cov-14', 'eng-epl-cov', 'Taiwo Awoniyi', 'Nigeria', 'NGA', 'RW', 'ST', NULL, 29, 77, 78, 65000),
('cov-16', 'eng-epl-cov', 'Frank Onyeka', 'Nigeria', 'NGA', 'CM', 'CAM', 'LM', 28, 76, 77, 55000),
('cov-18', 'eng-epl-cov', 'Loum Tchaouna', 'France', 'FRA', 'RW', 'ST', NULL, 23, 75, 81, 42000),
('cov-19', 'eng-epl-cov', 'Carl Rushworth', 'England', 'ENG', 'GK', NULL, NULL, 25, 75, 80, 40000),
('cov-20', 'eng-epl-cov', 'Kaine Kesler-Hayden', 'England', 'ENG', 'RB', 'RWB', NULL, 23, 74, 79, 35000),
('cov-21', 'eng-epl-cov', 'Jake Bidwell', 'England', 'ENG', 'LB', 'LWB', NULL, 33, 72, 72, 28000),
('cov-22', 'eng-epl-cov', 'Joel Latibeaudiere', 'Jamaica', 'JAM', 'RB', 'RWB', NULL, 26, 74, 76, 38000),
('cov-23', 'eng-epl-cov', 'B. Thomas-Asante', 'Ghana', 'GHA', 'RW', 'ST', NULL, 27, 74, 75, 38000),
('cov-24', 'eng-epl-cov', 'AurÃ¨le Amenda', 'Switzerland', 'SUI', 'CB', 'RB', NULL, 23, 75, 81, 42000),
('cov-25', 'eng-epl-cov', 'Dan Bentley', 'England', 'ENG', 'GK', NULL, NULL, 33, 73, 73, 30000),
('cov-26', 'eng-epl-cov', 'Luke Woolfenden', 'England', 'ENG', 'RB', 'RWB', NULL, 27, 74, 76, 38000),
('cov-27', 'eng-epl-cov', 'Milan van Ewijk', 'Netherlands', 'NED', 'CB', 'RB', NULL, 26, 76, 79, 48000),
('cov-28', 'eng-epl-cov', 'Josh Eccles', 'England', 'ENG', 'CM', 'CDM', NULL, 26, 74, 77, 36000),
('cov-29', 'eng-epl-cov', 'Victor Torp', 'Denmark', 'DEN', 'CDM', 'CM', NULL, 27, 75, 77, 42000),
('cov-30', 'eng-epl-cov', 'Stephen Mfuni', 'England', 'ENG', 'CB', 'RB', NULL, 18, 69, 80, 16000),
('cov-38', 'eng-epl-cov', 'Gustavo Hamer', 'Netherlands', 'NED', 'CM', 'CAM', 'LM', 29, 78, 78, 68000),
('cov-49', 'eng-epl-cov', 'Sidiki Cherif', 'Guinea', 'GUI', 'RW', 'ST', NULL, 19, 71, 80, 20000),
('cov-99', 'eng-epl-cov', 'Yann Gboho', 'France', 'FRA', 'RW', 'ST', NULL, 25, 75, 79, 45000);

-- ============================================================
-- Seed Data: Crystal Palace (eng-epl-cry)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, primary_position, secondary_position, tertiary_position, age, ovr, pot, wage) VALUES
('cry-01', 'eng-epl-cry', 'Dean Henderson', 'England', 'ENG', 'GK', NULL, NULL, 22, 82, 85, 97000),
('cry-03', 'eng-epl-cry', 'Tyrick Mitchell', 'England', 'ENG', 'LB', 'LWB', NULL, 31, 80, 81, 81000),
('cry-04', 'eng-epl-cry', 'Chadi Riad', 'England', 'ENG', 'RB', 'RWB', NULL, 19, 76, 79, 49000),
('cry-05', 'eng-epl-cry', 'Axel Disasi', 'England', 'ENG', 'CB', 'RB', NULL, 31, 77, 78, 57000),
('cry-06', 'eng-epl-cry', 'Jaydee Canvot', 'England', 'ENG', 'CB', 'LCB', 'RCB', 32, 78, 79, 65000),
('cry-07', 'eng-epl-cry', 'IsmaÃ¯la Sarr', 'England', 'ENG', 'LW', 'RW', NULL, 21, 76, 79, 49000),
('cry-08', 'eng-epl-cry', 'Jefferson Lerma', 'England', 'ENG', 'CM', 'CDM', NULL, 19, 81, 84, 89000),
('cry-09', 'eng-epl-cry', 'Eddie Nketiah', 'England', 'ENG', 'ST', NULL, NULL, 30, 81, 82, 89000),
('cry-10', 'eng-epl-cry', 'YÃ©remy Pino', 'England', 'ENG', 'ST', NULL, NULL, 32, 81, 82, 89000),
('cry-11', 'eng-epl-cry', 'Dwight McNeil', 'England', 'ENG', 'RW', 'ST', NULL, 21, 76, 79, 49000),
('cry-12', 'eng-epl-cry', 'Zavier Gozo', 'England', 'ENG', 'RW', 'ST', NULL, 23, 78, 81, 65000),
('cry-14', 'eng-epl-cry', 'Jean-Philippe Mateta', 'England', 'ENG', 'RW', 'ST', NULL, 26, 76, 77, 49000),
('cry-17', 'eng-epl-cry', 'Takehiro Tomiyasu', 'England', 'ENG', 'CB', 'LCB', 'RCB', 30, 77, 78, 57000),
('cry-18', 'eng-epl-cry', 'Daichi Kamada', 'England', 'ENG', 'CM', 'CDM', NULL, 19, 74, 77, 33000),
('cry-19', 'eng-epl-cry', 'Will Hughes', 'England', 'ENG', 'CM', 'CDM', NULL, 20, 78, 81, 65000),
('cry-20', 'eng-epl-cry', 'Adam Wharton', 'England', 'ENG', 'CM', 'CAM', 'LM', 24, 78, 79, 65000),
('cry-21', 'eng-epl-cry', 'Honest Ahanor', 'England', 'ENG', 'CB', 'LCB', 'RCB', 24, 78, 79, 65000),
('cry-22', 'eng-epl-cry', 'JÃ¸rgen Strand Larsen', 'England', 'ENG', 'ST', NULL, NULL, 19, 76, 79, 49000),
('cry-23', 'eng-epl-cry', 'Quinten Timber', 'England', 'ENG', 'CAM', 'CM', NULL, 24, 79, 80, 73000),
('cry-24', 'eng-epl-cry', 'DarÃ­o Osorio', 'England', 'ENG', 'ST', NULL, NULL, 33, 74, 75, 33000),
('cry-25', 'eng-epl-cry', 'Anan Khalaili', 'England', 'ENG', 'LB', 'LWB', NULL, 26, 82, 83, 97000),
('cry-26', 'eng-epl-cry', 'Chris Richards', 'England', 'ENG', 'CB', 'RB', NULL, 26, 77, 78, 57000),
('cry-28', 'eng-epl-cry', 'Cheick DoucourÃ©', 'England', 'ENG', 'CDM', 'CM', NULL, 28, 81, 82, 89000),
('cry-29', 'eng-epl-cry', 'Evann Guessand', 'England', 'ENG', 'ST', 'LW', 'RW', 26, 76, 77, 49000),
('cry-30', 'eng-epl-cry', 'Ã“scar Mingueza', 'England', 'ENG', 'CB', 'LCB', 'RCB', 31, 74, 75, 33000),
('cry-31', 'eng-epl-cry', 'Remi Matthews', 'England', 'ENG', 'GK', NULL, NULL, 23, 82, 85, 97000),
('cry-33', 'eng-epl-cry', 'Ben Chilwell', 'England', 'ENG', 'LB', 'LWB', NULL, 31, 79, 80, 73000),
('cry-44', 'eng-epl-cry', 'Walter BenÃ­tez', 'England', 'ENG', 'GK', NULL, NULL, 21, 82, 85, 97000);

-- ============================================================
-- Seed Data: Everton (eng-epl-eve)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, primary_position, secondary_position, tertiary_position, age, ovr, pot, wage) VALUES
('eve-01', 'eng-epl-eve', 'Jordan Pickford', 'England', 'ENG', 'GK', NULL, NULL, 30, 75, 76, 41000),
('eve-02', 'eng-epl-eve', 'Ainsley Maitland-Niles', 'England', 'ENG', 'RB', 'RWB', NULL, 33, 80, 81, 81000),
('eve-04', 'eng-epl-eve', 'Jarrad Branthwaite', 'England', 'ENG', 'LB', 'LWB', NULL, 33, 82, 83, 97000),
('eve-05', 'eng-epl-eve', 'Michael Keane', 'England', 'ENG', 'CB', 'RB', NULL, 29, 75, 76, 41000),
('eve-06', 'eng-epl-eve', 'James Tarkowski', 'England', 'ENG', 'CB', 'RB', NULL, 30, 79, 80, 73000),
('eve-08', 'eng-epl-eve', 'Kiernan Dewsbury-Hall', 'England', 'ENG', 'CAM', 'CM', NULL, 33, 81, 82, 89000),
('eve-10', 'eng-epl-eve', 'Jack Grealish', 'England', 'ENG', 'RW', 'ST', NULL, 20, 82, 85, 97000),
('eve-11', 'eng-epl-eve', 'Thierno Barry', 'England', 'ENG', 'ST', NULL, NULL, 21, 80, 83, 81000),
('eve-12', 'eng-epl-eve', 'Mark Travers', 'England', 'ENG', 'GK', NULL, NULL, 28, 81, 82, 89000),
('eve-15', 'eng-epl-eve', 'Jake O''Brien', 'England', 'ENG', 'RB', 'RWB', NULL, 21, 80, 83, 81000),
('eve-16', 'eng-epl-eve', 'Vitalii Mykolenko', 'England', 'ENG', 'CB', 'RB', NULL, 31, 76, 77, 49000),
('eve-19', 'eng-epl-eve', 'Tyrique George', 'England', 'ENG', 'LW', 'RW', NULL, 24, 78, 79, 65000),
('eve-20', 'eng-epl-eve', 'Tyler Dibling', 'England', 'ENG', 'ST', 'LW', 'RW', 33, 82, 83, 97000),
('eve-22', 'eng-epl-eve', 'Brennan Johnson', 'England', 'ENG', 'ST', NULL, NULL, 21, 79, 82, 73000),
('eve-23', 'eng-epl-eve', 'Christian NÃ¸rgaard', 'England', 'ENG', 'CM', 'CDM', NULL, 30, 75, 76, 41000),
('eve-24', 'eng-epl-eve', 'Charly Alcaraz', 'England', 'ENG', 'CAM', 'CM', NULL, 28, 76, 77, 49000),
('eve-30', 'eng-epl-eve', 'Hayden Hackney', 'England', 'ENG', 'CM', 'CDM', NULL, 31, 74, 75, 33000),
('eve-31', 'eng-epl-eve', 'Tom King', 'England', 'ENG', 'GK', NULL, NULL, 24, 82, 83, 97000),
('eve-34', 'eng-epl-eve', 'Merlin RÃ¶hl', 'England', 'ENG', 'CM', 'CDM', NULL, 23, 77, 80, 57000),
('eve-37', 'eng-epl-eve', 'James Garner', 'England', 'ENG', 'CAM', 'CM', NULL, 32, 74, 75, 33000),
('eve-45', 'eng-epl-eve', 'Harrison Armstrong', 'England', 'ENG', 'CM', 'CDM', NULL, 23, 78, 81, 65000);

-- ============================================================
-- Seed Data: Fulham (eng-epl-ful)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, primary_position, secondary_position, tertiary_position, age, ovr, pot, wage) VALUES
('ful-01', 'eng-epl-ful', 'Bernd Leno', 'England', 'ENG', 'GK', NULL, NULL, 21, 78, 81, 65000),
('ful-02', 'eng-epl-ful', 'Kenny Tete', 'England', 'ENG', 'CB', 'RB', NULL, 21, 76, 79, 49000),
('ful-03', 'eng-epl-ful', 'Calvin Bassey', 'England', 'ENG', 'CB', 'RB', NULL, 31, 75, 76, 41000),
('ful-04', 'eng-epl-ful', 'Jorge Cuenca', 'England', 'ENG', 'CB', 'LCB', 'RCB', 26, 82, 83, 97000),
('ful-05', 'eng-epl-ful', 'Joachim Andersen', 'England', 'ENG', 'LB', 'LWB', NULL, 22, 80, 83, 81000),
('ful-06', 'eng-epl-ful', 'Harrison Reed', 'England', 'ENG', 'CM', 'CAM', 'LM', 22, 79, 82, 73000),
('ful-07', 'eng-epl-ful', 'Gonzalo GarcÃ­a', 'England', 'ENG', 'ST', NULL, NULL, 32, 82, 83, 97000),
('ful-08', 'eng-epl-ful', 'CÃ©sar Palacios', 'England', 'ENG', 'CM', 'CAM', 'LM', 28, 76, 77, 49000),
('ful-09', 'eng-epl-ful', 'Rodrigo Muniz', 'England', 'ENG', 'ST', NULL, NULL, 20, 78, 81, 65000),
('ful-10', 'eng-epl-ful', 'Tom Cairney', 'England', 'ENG', 'CM', 'CDM', NULL, 24, 81, 82, 89000),
('ful-11', 'eng-epl-ful', 'Kevin', 'England', 'ENG', 'ST', NULL, NULL, 25, 79, 80, 73000),
('ful-14', 'eng-epl-ful', 'Oscar Bobb', 'England', 'ENG', 'ST', NULL, NULL, 22, 75, 78, 41000),
('ful-15', 'eng-epl-ful', 'Hugo Larsson', 'England', 'ENG', 'CM', 'CAM', 'LM', 28, 81, 82, 89000),
('ful-16', 'eng-epl-ful', 'Sander Berge', 'England', 'ENG', 'CM', 'CDM', NULL, 30, 82, 83, 97000),
('ful-17', 'eng-epl-ful', 'Alex Iwobi', 'England', 'ENG', 'CM', 'CAM', 'LM', 26, 80, 81, 81000),
('ful-18', 'eng-epl-ful', 'Jonah Kusi-Asare', 'England', 'ENG', 'ST', NULL, NULL, 24, 75, 76, 41000),
('ful-19', 'eng-epl-ful', 'Shea Charles', 'England', 'ENG', 'CM', 'CAM', 'LM', 25, 77, 78, 57000),
('ful-20', 'eng-epl-ful', 'Manuel Ãngel', 'England', 'ENG', 'CDM', 'CM', NULL, 27, 77, 78, 57000),
('ful-21', 'eng-epl-ful', 'Timothy Castagne', 'England', 'ENG', 'CB', 'RB', NULL, 27, 77, 78, 57000),
('ful-22', 'eng-epl-ful', 'David Affengruber', 'England', 'ENG', 'CB', 'LCB', 'RCB', 24, 80, 81, 81000),
('ful-23', 'eng-epl-ful', 'Benjamin Lecomte', 'England', 'ENG', 'GK', NULL, NULL, 21, 76, 79, 49000),
('ful-24', 'eng-epl-ful', 'Josh King', 'England', 'ENG', 'CM', 'CDM', NULL, 29, 82, 83, 97000),
('ful-30', 'eng-epl-ful', 'Ryan Sessegnon', 'England', 'ENG', 'CM', 'CAM', 'LM', 24, 77, 78, 57000),
('ful-32', 'eng-epl-ful', 'Emile Smith Rowe', 'England', 'ENG', 'CDM', 'CM', NULL, 26, 79, 80, 73000),
('ful-33', 'eng-epl-ful', 'Antonee Robinson', 'England', 'ENG', 'CB', 'LCB', 'RCB', 31, 77, 78, 57000),
('ful-36', 'eng-epl-ful', 'Alex Borto', 'England', 'ENG', 'GK', NULL, NULL, 23, 80, 83, 81000),
('ful-44', 'eng-epl-ful', 'Luc de Fougerolles', 'England', 'ENG', 'CB', 'RB', NULL, 25, 74, 75, 33000);

-- ============================================================
-- Seed Data: Hull City (eng-epl-hul)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, primary_position, secondary_position, tertiary_position, age, ovr, pot, wage) VALUES
('hul-01', 'eng-epl-hul', 'Jack Butland', 'England', 'ENG', 'GK', NULL, NULL, 30, 76, 77, 49000),
('hul-02', 'eng-epl-hul', 'Lewie Coyle', 'England', 'ENG', 'CB', 'RB', NULL, 27, 76, 77, 49000),
('hul-03', 'eng-epl-hul', 'Ryan Giles', 'England', 'ENG', 'CB', 'LCB', 'RCB', 33, 80, 81, 81000),
('hul-04', 'eng-epl-hul', 'Charlie Hughes', 'England', 'ENG', 'RB', 'RWB', NULL, 22, 77, 80, 57000),
('hul-05', 'eng-epl-hul', 'Hidemasa Morita', 'England', 'ENG', 'CDM', 'CM', NULL, 22, 76, 79, 49000),
('hul-06', 'eng-epl-hul', 'Semi Ajayi', 'England', 'ENG', 'CB', 'LCB', 'RCB', 25, 74, 75, 33000),
('hul-07', 'eng-epl-hul', 'Sorba Thomas', 'England', 'ENG', 'LW', 'RW', NULL, 23, 80, 83, 81000),
('hul-08', 'eng-epl-hul', 'Eliot Matazo', 'England', 'ENG', 'CM', 'CAM', 'LM', 31, 77, 78, 57000),
('hul-09', 'eng-epl-hul', 'Oli McBurnie', 'England', 'ENG', 'LW', 'RW', NULL, 19, 79, 82, 73000),
('hul-10', 'eng-epl-hul', 'Mohamed Belloumi', 'England', 'ENG', 'ST', 'LW', 'RW', 19, 74, 77, 33000),
('hul-11', 'eng-epl-hul', 'Joe Gelhardt', 'England', 'ENG', 'CM', 'CDM', NULL, 25, 75, 76, 41000),
('hul-12', 'eng-epl-hul', 'Dillon Phillips', 'England', 'ENG', 'GK', NULL, NULL, 29, 75, 76, 41000),
('hul-14', 'eng-epl-hul', 'Jens HjertÃ¸-Dahl', 'England', 'ENG', 'CAM', 'CM', NULL, 33, 79, 80, 73000),
('hul-15', 'eng-epl-hul', 'John Egan', 'England', 'ENG', 'LB', 'LWB', NULL, 24, 80, 81, 81000),
('hul-17', 'eng-epl-hul', 'Paddy McNair', 'England', 'ENG', 'RB', 'RWB', NULL, 20, 76, 79, 49000),
('hul-18', 'eng-epl-hul', 'Brooke Norton-Cuffy', 'England', 'ENG', 'LB', 'LWB', NULL, 32, 81, 82, 89000),
('hul-19', 'eng-epl-hul', 'Konstantinos Tzolakis', 'England', 'ENG', 'GK', NULL, NULL, 28, 75, 76, 41000),
('hul-20', 'eng-epl-hul', 'Ã“scar Zambrano', 'England', 'ENG', 'CAM', 'CM', NULL, 25, 74, 75, 33000),
('hul-21', 'eng-epl-hul', 'Elliot Stroud', 'England', 'ENG', 'ST', NULL, NULL, 33, 74, 75, 33000),
('hul-22', 'eng-epl-hul', 'Lucas Herrington', 'England', 'ENG', 'CB', 'RB', NULL, 24, 79, 80, 73000),
('hul-23', 'eng-epl-hul', 'Matt Targett', 'England', 'ENG', 'CB', 'RB', NULL, 23, 82, 85, 97000),
('hul-24', 'eng-epl-hul', 'Darko Gyabi', 'England', 'ENG', 'CDM', 'CM', NULL, 23, 82, 85, 97000),
('hul-25', 'eng-epl-hul', 'Matt Crooks', 'England', 'ENG', 'CM', 'CAM', 'LM', 30, 76, 77, 49000),
('hul-26', 'eng-epl-hul', 'Kieran Dowell', 'England', 'ENG', 'CAM', 'CM', NULL, 29, 79, 80, 73000),
('hul-27', 'eng-epl-hul', 'Regan Slater', 'England', 'ENG', 'CM', 'CAM', 'LM', 22, 74, 77, 33000),
('hul-29', 'eng-epl-hul', 'Lucas Gourna-Douath', 'England', 'ENG', 'CDM', 'CM', NULL, 31, 79, 80, 73000),
('hul-30', 'eng-epl-hul', 'David Akintola', 'England', 'ENG', 'RW', 'ST', NULL, 24, 75, 76, 41000),
('hul-32', 'eng-epl-hul', 'Nobel Mendy', 'England', 'ENG', 'LB', 'LWB', NULL, 27, 80, 81, 81000),
('hul-33', 'eng-epl-hul', 'AbdÃ¼lkadir Ã–mÃ¼r', 'England', 'ENG', 'CAM', 'CM', NULL, 24, 77, 78, 57000),
('hul-36', 'eng-epl-hul', 'Christos Mouzakitis', 'England', 'ENG', 'CM', 'CAM', 'LM', 27, 79, 80, 73000),
('hul-42', 'eng-epl-hul', 'Tim Iroegbunam', 'England', 'ENG', 'CM', 'CAM', 'LM', 27, 76, 77, 49000),
('hul-47', 'eng-epl-hul', 'Robinio Vaz', 'England', 'ENG', 'LW', 'RW', NULL, 30, 78, 79, 65000),
('hul-50', 'eng-epl-hul', 'Mohamed-Ali Cho', 'England', 'ENG', 'RW', 'ST', NULL, 19, 82, 85, 97000),
('hul-99', 'eng-epl-hul', 'Ilyas Ansah', 'England', 'ENG', 'ST', NULL, NULL, 23, 82, 85, 97000);

-- ============================================================
-- Seed Data: Ipswich Town (eng-epl-ips)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, primary_position, secondary_position, tertiary_position, age, ovr, pot, wage) VALUES
('ips-01', 'eng-epl-ips', 'Alex Palmer', 'England', 'ENG', 'GK', NULL, NULL, 32, 79, 80, 73000),
('ips-02', 'eng-epl-ips', 'Darnell Furlong', 'England', 'ENG', 'CB', 'RB', NULL, 32, 75, 76, 41000),
('ips-03', 'eng-epl-ips', 'Leif Davis', 'England', 'ENG', 'LB', 'LWB', NULL, 33, 78, 79, 65000),
('ips-04', 'eng-epl-ips', 'CÃ©dric KiprÃ©', 'England', 'ENG', 'RB', 'RWB', NULL, 27, 76, 77, 49000),
('ips-05', 'eng-epl-ips', 'Azor Matusiwa', 'England', 'ENG', 'CM', 'CAM', 'LM', 26, 82, 83, 97000),
('ips-06', 'eng-epl-ips', 'Issa Diop', 'England', 'ENG', 'CB', 'LCB', 'RCB', 24, 77, 78, 57000),
('ips-07', 'eng-epl-ips', 'Abdul Fatawu', 'England', 'ENG', 'ST', NULL, NULL, 29, 75, 76, 41000),
('ips-08', 'eng-epl-ips', 'Sindre Walle Egeli', 'England', 'ENG', 'LW', 'RW', NULL, 28, 81, 82, 89000),
('ips-09', 'eng-epl-ips', 'Zian Flemming', 'England', 'ENG', 'ST', 'LW', 'RW', 26, 75, 76, 41000),
('ips-10', 'eng-epl-ips', 'Julio Enciso', 'England', 'ENG', 'LW', 'RW', NULL, 22, 75, 78, 41000),
('ips-11', 'eng-epl-ips', 'Jaden Philogene', 'England', 'ENG', 'ST', NULL, NULL, 26, 79, 80, 73000),
('ips-12', 'eng-epl-ips', 'Florentino LuÃ­s', 'England', 'ENG', 'CM', 'CAM', 'LM', 25, 79, 80, 73000),
('ips-14', 'eng-epl-ips', 'Jack Taylor', 'England', 'ENG', 'CM', 'CAM', 'LM', 19, 74, 77, 33000),
('ips-19', 'eng-epl-ips', 'Emersonn', 'England', 'ENG', 'LW', 'RW', NULL, 26, 79, 80, 73000),
('ips-20', 'eng-epl-ips', 'Kasey McAteer', 'England', 'ENG', 'LW', 'RW', NULL, 31, 79, 80, 73000),
('ips-23', 'eng-epl-ips', 'SaÅ¡a LukiÄ‡', 'England', 'ENG', 'CM', 'CAM', 'LM', 31, 79, 80, 73000),
('ips-24', 'eng-epl-ips', 'Jacob Greaves', 'England', 'ENG', 'CB', 'RB', NULL, 33, 79, 80, 73000),
('ips-25', 'eng-epl-ips', 'Exequiel Palacios', 'England', 'ENG', 'CM', 'CAM', 'LM', 28, 76, 77, 49000),
('ips-26', 'eng-epl-ips', 'Dara O''Shea', 'England', 'ENG', 'LB', 'LWB', NULL, 20, 79, 82, 73000),
('ips-27', 'eng-epl-ips', 'David Button', 'England', 'ENG', 'GK', NULL, NULL, 20, 81, 84, 89000),
('ips-28', 'eng-epl-ips', 'Christian Walton', 'England', 'ENG', 'GK', NULL, NULL, 29, 74, 75, 33000),
('ips-29', 'eng-epl-ips', 'Chuba Akpom', 'England', 'ENG', 'RW', 'ST', NULL, 24, 75, 76, 41000),
('ips-32', 'eng-epl-ips', 'Marcelino NÃºÃ±ez', 'England', 'ENG', 'CM', 'CAM', 'LM', 27, 79, 80, 73000),
('ips-33', 'eng-epl-ips', 'Anis Mehmeti', 'England', 'ENG', 'ST', NULL, NULL, 31, 76, 77, 49000),
('ips-37', 'eng-epl-ips', 'Kjell Scherpen', 'England', 'ENG', 'GK', NULL, NULL, 26, 78, 79, 65000),
('ips-38', 'eng-epl-ips', 'Daizen Maeda', 'England', 'ENG', 'ST', 'LW', 'RW', 27, 79, 80, 73000),
('ips-42', 'eng-epl-ips', 'Abdoul Ouattara', 'England', 'ENG', 'CB', 'LCB', 'RCB', 19, 80, 83, 81000),
('ips-47', 'eng-epl-ips', 'Jack Clarke', 'England', 'ENG', 'RW', 'ST', NULL, 31, 81, 82, 89000);

-- ============================================================
-- Seed Data: Leeds United (eng-epl-lee)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, primary_position, secondary_position, tertiary_position, age, ovr, pot, wage) VALUES
('lee-01', 'eng-epl-lee', 'James Trafford', 'England', 'ENG', 'GK', NULL, NULL, 31, 78, 79, 65000),
('lee-02', 'eng-epl-lee', 'Jayden Bogle', 'England', 'ENG', 'CB', 'RB', NULL, 26, 82, 83, 97000),
('lee-03', 'eng-epl-lee', 'Gabriel Gudmundsson', 'England', 'ENG', 'CB', 'LCB', 'RCB', 23, 81, 84, 89000),
('lee-04', 'eng-epl-lee', 'Ethan Ampadu', 'England', 'ENG', 'CM', 'CAM', 'LM', 28, 77, 78, 57000),
('lee-05', 'eng-epl-lee', 'Tarik MuharemoviÄ‡', 'England', 'ENG', 'CB', 'LCB', 'RCB', 22, 80, 83, 81000),
('lee-06', 'eng-epl-lee', 'Joe Rodon', 'England', 'ENG', 'RB', 'RWB', NULL, 26, 76, 77, 49000),
('lee-07', 'eng-epl-lee', 'Daniel James', 'England', 'ENG', 'CM', 'CAM', 'LM', 31, 81, 82, 89000),
('lee-08', 'eng-epl-lee', 'Sean Longstaff', 'England', 'ENG', 'CDM', 'CM', NULL, 28, 81, 82, 89000),
('lee-09', 'eng-epl-lee', 'Dominic Calvert-Lewin', 'England', 'ENG', 'ST', NULL, NULL, 26, 77, 78, 57000),
('lee-10', 'eng-epl-lee', 'Harry Wilson', 'England', 'ENG', 'CAM', 'CM', NULL, 19, 82, 85, 97000),
('lee-11', 'eng-epl-lee', 'Brenden Aaronson', 'England', 'ENG', 'CM', 'CAM', 'LM', 21, 78, 81, 65000),
('lee-14', 'eng-epl-lee', 'Lukas Nmecha', 'England', 'ENG', 'ST', NULL, NULL, 20, 78, 81, 65000),
('lee-15', 'eng-epl-lee', 'Jaka Bijol', 'England', 'ENG', 'LB', 'LWB', NULL, 31, 76, 77, 49000),
('lee-16', 'eng-epl-lee', 'Michael Zetterer', 'England', 'ENG', 'GK', NULL, NULL, 29, 77, 78, 57000),
('lee-18', 'eng-epl-lee', 'Anton Stach', 'England', 'ENG', 'CM', 'CDM', NULL, 31, 77, 78, 57000),
('lee-19', 'eng-epl-lee', 'Noah Okafor', 'England', 'ENG', 'ST', NULL, NULL, 33, 76, 77, 49000),
('lee-21', 'eng-epl-lee', 'Alex Cairns', 'England', 'ENG', 'GK', NULL, NULL, 21, 82, 85, 97000),
('lee-22', 'eng-epl-lee', 'Ao Tanaka', 'England', 'ENG', 'CAM', 'CM', NULL, 28, 79, 80, 73000),
('lee-23', 'eng-epl-lee', 'Jean-MattÃ©o Bahoya', 'England', 'ENG', 'ST', NULL, NULL, 32, 81, 82, 89000),
('lee-24', 'eng-epl-lee', 'James Justin', 'England', 'ENG', 'RB', 'RWB', NULL, 31, 75, 76, 41000),
('lee-26', 'eng-epl-lee', 'Melvin Bard', 'England', 'ENG', 'CB', 'RB', NULL, 22, 81, 84, 89000),
('lee-30', 'eng-epl-lee', 'Nico Elvedi', 'England', 'ENG', 'CB', 'RB', NULL, 31, 77, 78, 57000),
('lee-44', 'eng-epl-lee', 'Ilia Gruev', 'England', 'ENG', 'CM', 'CAM', 'LM', 20, 79, 82, 73000),
('lee-99', 'eng-epl-lee', 'Mateo Joseph', 'England', 'ENG', 'LW', 'RW', NULL, 21, 79, 82, 73000);

-- ============================================================
-- Seed Data: Liverpool (eng-epl-liv)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, primary_position, secondary_position, tertiary_position, age, ovr, pot, wage) VALUES
('liv-01', 'eng-epl-liv', 'Alisson Becker', 'Brazil', 'BRA', 'GK', NULL, NULL, 29, 80, 81, 81000),
('liv-02', 'eng-epl-liv', 'Joe Gomez', 'England', 'ENG', 'RB', 'RWB', NULL, 23, 79, 82, 73000),
('liv-03', 'eng-epl-liv', 'Wataru Endo', 'England', 'ENG', 'CAM', 'CM', NULL, 27, 82, 83, 97000),
('liv-04', 'eng-epl-liv', 'Virgil van Dijk', 'Netherlands', 'NED', 'CB', 'LCB', 'RCB', 22, 78, 81, 65000),
('liv-05', 'eng-epl-liv', 'JÃ©rÃ©my Jacquet', 'England', 'ENG', 'CB', 'RB', NULL, 24, 80, 81, 81000),
('liv-06', 'eng-epl-liv', 'Milos Kerkez', 'England', 'ENG', 'CB', 'RB', NULL, 27, 76, 77, 49000),
('liv-07', 'eng-epl-liv', 'Florian Wirtz', 'Germany', 'GER', 'CAM', 'LW', 'CM', 27, 81, 82, 89000),
('liv-08', 'eng-epl-liv', 'Dominik Szoboszlai', 'Hungary', 'HUN', 'CAM', 'CM', 'RW', 25, 76, 77, 49000),
('liv-09', 'eng-epl-liv', 'Alexander Isak', 'Sweden', 'SWE', 'ST', 'LW', NULL, 20, 77, 80, 57000),
('liv-10', 'eng-epl-liv', 'Alexis Mac Allister', 'Argentina', 'ARG', 'CM', 'CDM', 'CAM', 29, 80, 81, 81000),
('liv-12', 'eng-epl-liv', 'Conor Bradley', 'England', 'ENG', 'CB', 'LCB', 'RCB', 32, 82, 83, 97000),
('liv-14', 'eng-epl-liv', 'Federico Chiesa', 'England', 'ENG', 'ST', 'LW', 'RW', 23, 81, 84, 89000),
('liv-15', 'eng-epl-liv', 'Giovanni Leoni', 'England', 'ENG', 'LB', 'LWB', NULL, 29, 76, 77, 49000),
('liv-18', 'eng-epl-liv', 'Cody Gakpo', 'Netherlands', 'NED', 'ST', NULL, NULL, 32, 78, 79, 65000),
('liv-21', 'eng-epl-liv', 'Kostas Tsimikas', 'England', 'ENG', 'CB', 'LCB', 'RCB', 33, 82, 83, 97000),
('liv-22', 'eng-epl-liv', 'Hugo Ekitike', 'England', 'ENG', 'RW', 'ST', NULL, 29, 76, 77, 49000),
('liv-23', 'eng-epl-liv', 'VÃ­ctor MuÃ±oz', 'England', 'ENG', 'ST', 'LW', 'RW', 25, 80, 81, 81000),
('liv-25', 'eng-epl-liv', 'Giorgi Mamardashvili', 'England', 'ENG', 'GK', NULL, NULL, 31, 77, 78, 57000),
('liv-28', 'eng-epl-liv', 'Freddie Woodman', 'England', 'ENG', 'GK', NULL, NULL, 24, 81, 82, 89000),
('liv-29', 'eng-epl-liv', 'Bradley Barcola', 'England', 'ENG', 'ST', 'LW', 'RW', 31, 75, 76, 41000),
('liv-30', 'eng-epl-liv', 'Jeremie Frimpong', 'Netherlands', 'NED', 'RWB', 'RB', 'RW', 21, 76, 79, 49000),
('liv-33', 'eng-epl-liv', 'Ronald AraÃºjo', 'Uruguay', 'URU', 'CB', 'LCB', 'RCB', 25, 79, 80, 73000),
('liv-38', 'eng-epl-liv', 'Ryan Gravenberch', 'Netherlands', 'NED', 'CDM', 'CM', NULL, 29, 82, 83, 97000),
('liv-42', 'eng-epl-liv', 'Trey Nyoni', 'England', 'ENG', 'CM', 'CDM', NULL, 26, 80, 81, 81000),
('liv-53', 'eng-epl-liv', 'James McConnell', 'England', 'ENG', 'CM', 'CAM', 'LM', 19, 79, 82, 73000),
('liv-56', 'eng-epl-liv', 'VÃ­tÄ›zslav JaroÅ¡', 'England', 'ENG', 'GK', NULL, NULL, 33, 74, 75, 33000),
('liv-73', 'eng-epl-liv', 'Rio Ngumoha', 'England', 'ENG', 'LW', 'RW', NULL, 26, 80, 81, 81000),
('liv-95', 'eng-epl-liv', 'Harvey Davies', 'England', 'ENG', 'GK', NULL, NULL, 27, 79, 80, 73000);

-- ============================================================
-- Seed Data: Manchester City (eng-epl-mci)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, primary_position, secondary_position, tertiary_position, age, ovr, pot, wage) VALUES
('mci-01', 'eng-epl-mci', 'Gianluigi Donnarumma', 'Italy', 'ITA', 'GK', NULL, NULL, 25, 75, 76, 41000),
('mci-03', 'eng-epl-mci', 'RÃºben Dias', 'Portugal', 'POR', 'CB', 'LCB', 'RCB', 24, 75, 76, 41000),
('mci-05', 'eng-epl-mci', 'Elliot Anderson', 'England', 'ENG', 'CM', 'CDM', NULL, 32, 78, 79, 65000),
('mci-06', 'eng-epl-mci', 'Marc GuÃ©hi', 'England', 'ENG', 'CB', 'LCB', 'RCB', 29, 79, 80, 73000),
('mci-07', 'eng-epl-mci', 'Iliman Ndiaye', 'Senegal', 'SEN', 'ST', 'LW', 'RW', 29, 74, 75, 33000),
('mci-08', 'eng-epl-mci', 'Mateo KovaÄiÄ‡', 'Croatia', 'CRO', 'CDM', 'CM', NULL, 26, 82, 83, 97000),
('mci-09', 'eng-epl-mci', 'Erling Haaland', 'Norway', 'NOR', 'ST', NULL, NULL, 28, 78, 79, 65000),
('mci-10', 'eng-epl-mci', 'Rayan Cherki', 'France', 'FRA', 'CM', 'CAM', 'LM', 32, 78, 79, 65000),
('mci-11', 'eng-epl-mci', 'JÃ©rÃ©my Doku', 'Belgium', 'BEL', 'LW', 'RW', NULL, 22, 82, 85, 97000),
('mci-13', 'eng-epl-mci', 'Marcus Bettinelli', 'England', 'ENG', 'GK', NULL, NULL, 33, 80, 81, 81000),
('mci-17', 'eng-epl-mci', 'Enzo FernÃ¡ndez', 'Argentina', 'ARG', 'CM', 'CAM', 'LM', 25, 82, 83, 97000),
('mci-21', 'eng-epl-mci', 'Rayan AÃ¯t-Nouri', 'Algeria', 'ALG', 'LB', 'LWB', NULL, 20, 77, 80, 57000),
('mci-22', 'eng-epl-mci', 'Vitor Reis', 'Brazil', 'BRA', 'CB', 'RB', NULL, 32, 76, 77, 49000),
('mci-24', 'eng-epl-mci', 'JoÅ¡ko Gvardiol', 'Croatia', 'CRO', 'LB', 'CB', NULL, 24, 82, 83, 97000),
('mci-27', 'eng-epl-mci', 'Matheus Nunes', 'Portugal', 'POR', 'RB', 'RWB', NULL, 22, 81, 84, 89000),
('mci-28', 'eng-epl-mci', 'GerÃ³nimo Rulli', 'Argentina', 'ARG', 'GK', NULL, NULL, 22, 78, 81, 65000),
('mci-32', 'eng-epl-mci', 'Ayyoub Bouaddi', 'France', 'FRA', 'CAM', 'CM', NULL, 26, 80, 81, 81000),
('mci-33', 'eng-epl-mci', 'Nico O''Reilly', 'England', 'ENG', 'CAM', 'CM', NULL, 27, 80, 81, 81000),
('mci-37', 'eng-epl-mci', 'Allan', 'Brazil', 'BRA', 'ST', NULL, NULL, 23, 76, 79, 49000),
('mci-42', 'eng-epl-mci', 'Antoine Semenyo', 'Ghana', 'GHA', 'ST', NULL, NULL, 19, 76, 79, 49000),
('mci-45', 'eng-epl-mci', 'Abdukodir Khusanov', 'Uzbekistan', 'UZB', 'LB', 'LWB', NULL, 30, 81, 82, 89000),
('mci-47', 'eng-epl-mci', 'Phil Foden', 'England', 'ENG', 'CAM', 'RW', 'LW', 24, 81, 82, 89000),
('mci-56', 'eng-epl-mci', 'Ryan McAidoo', 'England', 'ENG', 'RW', 'ST', NULL, 19, 74, 77, 33000),
('mci-59', 'eng-epl-mci', 'Josh Wilson-Esbrand', 'England', 'ENG', 'RB', 'RWB', NULL, 28, 78, 79, 65000),
('mci-61', 'eng-epl-mci', 'Kaden Braithwaite', 'England', 'ENG', 'LB', 'LWB', NULL, 33, 81, 82, 89000),
('mci-75', 'eng-epl-mci', 'Floyd Samba', 'England', 'ENG', 'CDM', 'CM', NULL, 33, 74, 75, 33000),
('mci-82', 'eng-epl-mci', 'Rico Lewis', 'England', 'ENG', 'CB', 'LCB', 'RCB', 29, 77, 78, 57000);

-- ============================================================
-- Seed Data: Manchester United (eng-epl-mun)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, primary_position, secondary_position, tertiary_position, age, ovr, pot, wage) VALUES
('mun-01', 'eng-epl-mun', 'Senne Lammens', 'England', 'ENG', 'GK', NULL, NULL, 26, 78, 79, 65000),
('mun-02', 'eng-epl-mun', 'Diogo Dalot', 'Portugal', 'POR', 'CB', 'LCB', 'RCB', 26, 79, 80, 73000),
('mun-03', 'eng-epl-mun', 'Noussair Mazraoui', 'Morocco', 'MAR', 'CB', 'LCB', 'RCB', 21, 76, 79, 49000),
('mun-04', 'eng-epl-mun', 'Matthijs de Ligt', 'Netherlands', 'NED', 'LB', 'LWB', NULL, 22, 76, 79, 49000),
('mun-05', 'eng-epl-mun', 'Harry Maguire', 'England', 'ENG', 'RB', 'RWB', NULL, 30, 82, 83, 97000),
('mun-06', 'eng-epl-mun', 'Lisandro MartÃ­nez', 'Argentina', 'ARG', 'CB', 'RB', NULL, 24, 78, 79, 65000),
('mun-07', 'eng-epl-mun', 'Mason Mount', 'England', 'ENG', 'CAM', 'CM', NULL, 25, 77, 78, 57000),
('mun-08', 'eng-epl-mun', 'Bruno Fernandes', 'Portugal', 'POR', 'CAM', 'CM', 'RW', 20, 77, 80, 57000),
('mun-09', 'eng-epl-mun', 'Marcus Rashford', 'England', 'ENG', 'LW', 'ST', NULL, 30, 74, 75, 33000),
('mun-10', 'eng-epl-mun', 'Matheus Cunha', 'England', 'ENG', 'ST', 'LW', 'RW', 31, 77, 78, 57000),
('mun-11', 'eng-epl-mun', 'Joshua Zirkzee', 'Netherlands', 'NED', 'ST', NULL, NULL, 22, 77, 80, 57000),
('mun-12', 'eng-epl-mun', 'Karl Darlow', 'England', 'ENG', 'GK', NULL, NULL, 25, 82, 83, 97000),
('mun-13', 'eng-epl-mun', 'Patrick Dorgu', 'England', 'ENG', 'CB', 'RB', NULL, 31, 82, 83, 97000),
('mun-15', 'eng-epl-mun', 'Leny Yoro', 'France', 'FRA', 'CB', 'RB', NULL, 28, 81, 82, 89000),
('mun-16', 'eng-epl-mun', 'Amad Diallo', 'Ivory Coast', 'CIV', 'ST', 'LW', 'RW', 26, 74, 75, 33000),
('mun-17', 'eng-epl-mun', 'Andrey Santos', 'England', 'ENG', 'CAM', 'CM', NULL, 19, 80, 83, 81000),
('mun-18', 'eng-epl-mun', 'Youri Tielemans', 'England', 'ENG', 'CAM', 'CM', NULL, 31, 80, 81, 81000),
('mun-19', 'eng-epl-mun', 'Bryan Mbeumo', 'England', 'ENG', 'ST', 'LW', 'RW', 23, 82, 85, 97000),
('mun-20', 'eng-epl-mun', 'Carlos Baleba', 'England', 'ENG', 'CAM', 'CM', NULL, 29, 81, 82, 89000),
('mun-22', 'eng-epl-mun', 'Tom Heaton', 'England', 'ENG', 'GK', NULL, NULL, 20, 79, 82, 73000),
('mun-23', 'eng-epl-mun', 'Luke Shaw', 'England', 'ENG', 'RB', 'RWB', NULL, 32, 79, 80, 73000),
('mun-25', 'eng-epl-mun', 'Manuel Ugarte', 'Uruguay', 'URU', 'CM', 'CAM', 'LM', 33, 79, 80, 73000),
('mun-26', 'eng-epl-mun', 'Ayden Heaven', 'England', 'ENG', 'CB', 'RB', NULL, 31, 75, 76, 41000),
('mun-30', 'eng-epl-mun', 'Benjamin Å eÅ¡ko', 'Slovenia', 'SVN', 'RW', 'ST', NULL, 29, 78, 79, 65000),
('mun-31', 'eng-epl-mun', 'Shea Lacey', 'England', 'ENG', 'ST', NULL, NULL, 24, 79, 80, 73000),
('mun-37', 'eng-epl-mun', 'Kobbie Mainoo', 'England', 'ENG', 'CM', 'CAM', 'LM', 29, 78, 79, 65000),
('mun-38', 'eng-epl-mun', 'Jack Fletcher', 'England', 'ENG', 'CM', 'CAM', 'LM', 19, 77, 80, 57000),
('mun-39', 'eng-epl-mun', 'Tyler Fletcher', 'England', 'ENG', 'CM', 'CAM', 'LM', 30, 79, 80, 73000),
('mun-41', 'eng-epl-mun', 'Harry Amass', 'England', 'ENG', 'CB', 'RB', NULL, 21, 76, 79, 49000),
('mun-45', 'eng-epl-mun', 'Dermot Mee', 'England', 'ENG', 'GK', NULL, NULL, 26, 78, 79, 65000);

-- ============================================================
-- Seed Data: Newcastle United (eng-epl-new)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, primary_position, secondary_position, tertiary_position, age, ovr, pot, wage) VALUES
('new-01', 'eng-epl-new', 'Nick Pope', 'England', 'ENG', 'GK', NULL, NULL, 31, 79, 80, 73000),
('new-02', 'eng-epl-new', 'Tino Livramento', 'England', 'ENG', 'LB', 'LWB', NULL, 28, 77, 78, 57000),
('new-03', 'eng-epl-new', 'Lewis Hall', 'England', 'ENG', 'LB', 'LWB', NULL, 24, 76, 77, 49000),
('new-04', 'eng-epl-new', 'Sven Botman', 'England', 'ENG', 'CB', 'RB', NULL, 20, 82, 85, 97000),
('new-05', 'eng-epl-new', 'Fabian SchÃ¤r', 'England', 'ENG', 'CB', 'LCB', 'RCB', 31, 82, 83, 97000),
('new-06', 'eng-epl-new', 'Nico GonzÃ¡lez', 'England', 'ENG', 'CM', 'CDM', NULL, 30, 76, 77, 49000),
('new-07', 'eng-epl-new', 'Joelinton', 'England', 'ENG', 'ST', 'LW', 'RW', 27, 80, 81, 81000),
('new-08', 'eng-epl-new', 'Aladji Bamba', 'England', 'ENG', 'CM', 'CDM', NULL, 24, 79, 80, 73000),
('new-09', 'eng-epl-new', 'Yoane Wissa', 'England', 'ENG', 'ST', 'LW', 'RW', 19, 75, 78, 41000),
('new-10', 'eng-epl-new', 'William Osula', 'England', 'ENG', 'ST', 'LW', 'RW', 20, 78, 81, 65000),
('new-11', 'eng-epl-new', 'Harvey Barnes', 'England', 'ENG', 'ST', NULL, NULL, 26, 80, 81, 81000),
('new-12', 'eng-epl-new', 'Malick Thiaw', 'England', 'ENG', 'RB', 'RWB', NULL, 19, 75, 78, 41000),
('new-14', 'eng-epl-new', 'Sean Steur', 'England', 'ENG', 'CAM', 'CM', NULL, 26, 80, 81, 81000),
('new-17', 'eng-epl-new', 'Bazoumana TourÃ©', 'England', 'ENG', 'ST', 'LW', 'RW', 20, 80, 83, 81000),
('new-19', 'eng-epl-new', 'Anthony Elanga', 'England', 'ENG', 'LW', 'RW', NULL, 31, 76, 77, 49000),
('new-20', 'eng-epl-new', 'M. Fernandez-Pardo', 'England', 'ENG', 'ST', NULL, NULL, 25, 78, 79, 65000),
('new-21', 'eng-epl-new', 'LukÃ¡Å¡ HornÃ­Äek', 'England', 'ENG', 'GK', NULL, NULL, 21, 75, 78, 41000),
('new-23', 'eng-epl-new', 'Jacob Murphy', 'England', 'ENG', 'CM', 'CDM', NULL, 20, 74, 77, 33000),
('new-24', 'eng-epl-new', 'Ewen Jaouen', 'England', 'ENG', 'GK', NULL, NULL, 24, 82, 83, 97000),
('new-28', 'eng-epl-new', 'Joe Willock', 'England', 'ENG', 'CDM', 'CM', NULL, 20, 79, 82, 73000),
('new-29', 'eng-epl-new', 'Mark Gillespie', 'England', 'ENG', 'GK', NULL, NULL, 21, 77, 80, 57000),
('new-33', 'eng-epl-new', 'Dan Burn', 'England', 'ENG', 'RB', 'RWB', NULL, 27, 77, 78, 57000),
('new-37', 'eng-epl-new', 'Amar DediÄ‡', 'England', 'ENG', 'CB', 'RB', NULL, 24, 79, 80, 73000),
('new-41', 'eng-epl-new', 'Jacob Ramsey', 'England', 'ENG', 'CDM', 'CM', NULL, 31, 80, 81, 81000),
('new-67', 'eng-epl-new', 'Lewis Miley', 'England', 'ENG', 'CM', 'CAM', 'LM', 28, 77, 78, 57000);

-- ============================================================
-- Seed Data: Nottingham Forest (eng-epl-nfo)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, primary_position, secondary_position, tertiary_position, age, ovr, pot, wage) VALUES
('nfo-02', 'eng-epl-nfo', 'Ousmane Diomande', 'England', 'ENG', 'RB', 'RWB', NULL, 19, 75, 78, 41000),
('nfo-03', 'eng-epl-nfo', 'Neco Williams', 'England', 'ENG', 'LB', 'LWB', NULL, 20, 75, 78, 41000),
('nfo-05', 'eng-epl-nfo', 'Murillo', 'England', 'ENG', 'CB', 'LCB', 'RCB', 33, 75, 76, 41000),
('nfo-06', 'eng-epl-nfo', 'Ibrahim SangarÃ©', 'England', 'ENG', 'CM', 'CDM', NULL, 28, 81, 82, 89000),
('nfo-07', 'eng-epl-nfo', 'Callum Hudson-Odoi', 'England', 'ENG', 'LW', 'RW', NULL, 32, 76, 77, 49000),
('nfo-08', 'eng-epl-nfo', 'NicolÃ¡s DomÃ­nguez', 'England', 'ENG', 'CM', 'CAM', 'LM', 26, 81, 82, 89000),
('nfo-09', 'eng-epl-nfo', 'Chris Wood', 'England', 'ENG', 'RW', 'ST', NULL, 20, 79, 82, 73000),
('nfo-10', 'eng-epl-nfo', 'Morgan Gibbs-White', 'England', 'ENG', 'CAM', 'CM', NULL, 24, 77, 78, 57000),
('nfo-11', 'eng-epl-nfo', 'Igor Jesus', 'England', 'ENG', 'LW', 'RW', NULL, 19, 76, 79, 49000),
('nfo-12', 'eng-epl-nfo', 'John Victor', 'England', 'ENG', 'GK', NULL, NULL, 33, 77, 78, 57000),
('nfo-14', 'eng-epl-nfo', 'Dan Ndoye', 'England', 'ENG', 'ST', 'LW', 'RW', 33, 74, 75, 33000),
('nfo-15', 'eng-epl-nfo', 'Arnaud Kalimuendo', 'England', 'ENG', 'ST', 'LW', 'RW', 20, 78, 81, 65000),
('nfo-19', 'eng-epl-nfo', 'Liam Delap', 'England', 'ENG', 'ST', NULL, NULL, 24, 79, 80, 73000),
('nfo-21', 'eng-epl-nfo', 'Xaver Schlager', 'England', 'ENG', 'CAM', 'CM', NULL, 26, 80, 81, 81000),
('nfo-22', 'eng-epl-nfo', 'Ryan Yates', 'England', 'ENG', 'CDM', 'CM', NULL, 26, 78, 79, 65000),
('nfo-23', 'eng-epl-nfo', 'Jair Cunha', 'England', 'ENG', 'CB', 'LCB', 'RCB', 21, 82, 85, 97000),
('nfo-24', 'eng-epl-nfo', 'James McAtee', 'England', 'ENG', 'CM', 'CDM', NULL, 22, 82, 85, 97000),
('nfo-25', 'eng-epl-nfo', 'Luca Netz', 'England', 'ENG', 'CB', 'RB', NULL, 25, 78, 79, 65000),
('nfo-26', 'eng-epl-nfo', 'Matz Sels', 'England', 'ENG', 'GK', NULL, NULL, 25, 79, 80, 73000),
('nfo-27', 'eng-epl-nfo', 'Daniel MuÃ±oz', 'England', 'ENG', 'CB', 'LCB', 'RCB', 19, 77, 80, 57000),
('nfo-31', 'eng-epl-nfo', 'Nikola MilenkoviÄ‡', 'England', 'ENG', 'CB', 'LCB', 'RCB', 25, 76, 77, 49000),
('nfo-33', 'eng-epl-nfo', 'Steven Benda', 'England', 'ENG', 'GK', NULL, NULL, 23, 80, 83, 81000),
('nfo-34', 'eng-epl-nfo', 'Ola Aina', 'England', 'ENG', 'LB', 'LWB', NULL, 31, 79, 80, 73000),
('nfo-37', 'eng-epl-nfo', 'NicolÃ² Savona', 'England', 'ENG', 'CB', 'LCB', 'RCB', 30, 76, 77, 49000);

-- ============================================================
-- Seed Data: Sunderland (eng-epl-sun)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, primary_position, secondary_position, tertiary_position, age, ovr, pot, wage) VALUES
('sun-04', 'eng-epl-sun', 'Kevin Danso', 'England', 'ENG', 'RB', 'RWB', NULL, 19, 78, 81, 65000),
('sun-05', 'eng-epl-sun', 'Daniel Ballard', 'England', 'ENG', 'CB', 'LCB', 'RCB', 26, 78, 79, 65000),
('sun-06', 'eng-epl-sun', 'Dayann Methalie', 'England', 'ENG', 'RB', 'RWB', NULL, 24, 82, 83, 97000),
('sun-07', 'eng-epl-sun', 'Chemsdine Talbi', 'England', 'ENG', 'ST', 'LW', 'RW', 20, 74, 77, 33000),
('sun-08', 'eng-epl-sun', 'Alan Browne', 'England', 'ENG', 'CDM', 'CM', NULL, 23, 75, 78, 41000),
('sun-09', 'eng-epl-sun', 'Brian Brobbey', 'England', 'ENG', 'ST', 'LW', 'RW', 21, 82, 85, 97000),
('sun-10', 'eng-epl-sun', 'Nilson Angulo', 'England', 'ENG', 'ST', 'LW', 'RW', 24, 77, 78, 57000),
('sun-11', 'eng-epl-sun', 'Chris Rigg', 'England', 'ENG', 'CM', 'CDM', NULL, 33, 74, 75, 33000),
('sun-12', 'eng-epl-sun', 'Thomas Meunier', 'England', 'ENG', 'LB', 'LWB', NULL, 23, 77, 80, 57000),
('sun-13', 'eng-epl-sun', 'Luke O''Nien', 'England', 'ENG', 'CM', 'CDM', NULL, 23, 74, 77, 33000),
('sun-14', 'eng-epl-sun', 'Romaine Mundle', 'England', 'ENG', 'ST', NULL, NULL, 32, 81, 82, 89000),
('sun-15', 'eng-epl-sun', 'Omar Alderete', 'England', 'ENG', 'CB', 'RB', NULL, 33, 78, 79, 65000),
('sun-17', 'eng-epl-sun', 'Reinildo', 'England', 'ENG', 'RB', 'RWB', NULL, 23, 75, 78, 41000),
('sun-18', 'eng-epl-sun', 'Wilson Isidor', 'England', 'ENG', 'RW', 'ST', NULL, 24, 81, 82, 89000),
('sun-19', 'eng-epl-sun', 'Habib Diarra', 'England', 'ENG', 'CM', 'CDM', NULL, 33, 76, 77, 49000),
('sun-20', 'eng-epl-sun', 'Nordi Mukiele', 'England', 'ENG', 'RB', 'RWB', NULL, 30, 77, 78, 57000),
('sun-21', 'eng-epl-sun', 'Simon Moore', 'England', 'ENG', 'GK', NULL, NULL, 23, 75, 78, 41000),
('sun-22', 'eng-epl-sun', 'Robin Roefs', 'England', 'ENG', 'GK', NULL, NULL, 25, 76, 77, 49000),
('sun-27', 'eng-epl-sun', 'Noah Sadiki', 'England', 'ENG', 'CDM', 'CM', NULL, 20, 78, 81, 65000),
('sun-28', 'eng-epl-sun', 'Enzo Le FÃ©e', 'England', 'ENG', 'CM', 'CDM', NULL, 27, 76, 77, 49000),
('sun-29', 'eng-epl-sun', 'Jules Ahoka', 'England', 'ENG', 'CAM', 'CM', NULL, 33, 75, 76, 41000),
('sun-31', 'eng-epl-sun', 'Melker Ellborg', 'England', 'ENG', 'GK', NULL, NULL, 20, 77, 80, 57000),
('sun-32', 'eng-epl-sun', 'Trai Hume', 'England', 'ENG', 'LB', 'LWB', NULL, 23, 80, 83, 81000),
('sun-34', 'eng-epl-sun', 'Granit Xhaka', 'England', 'ENG', 'CM', 'CDM', NULL, 27, 78, 79, 65000),
('sun-37', 'eng-epl-sun', 'Jocelin Ta Bi', 'England', 'ENG', 'ST', NULL, NULL, 29, 80, 81, 81000),
('sun-39', 'eng-epl-sun', 'Malick Fofana', 'England', 'ENG', 'ST', NULL, NULL, 32, 81, 82, 89000),
('sun-42', 'eng-epl-sun', 'Aji Alese', 'England', 'ENG', 'LB', 'LWB', NULL, 19, 78, 81, 65000),
('sun-46', 'eng-epl-sun', 'Abdoullah Ba', 'England', 'ENG', 'CM', 'CAM', 'LM', 26, 81, 82, 89000),
('sun-99', 'eng-epl-sun', 'Juan Riquelme Angulo', 'England', 'ENG', 'ST', 'LW', 'RW', 24, 82, 83, 97000);

-- ============================================================
-- Seed Data: Tottenham Hotspur (eng-epl-tot)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, primary_position, secondary_position, tertiary_position, age, ovr, pot, wage) VALUES
('tot-03', 'eng-epl-tot', 'Andy Robertson', 'England', 'ENG', 'LB', 'LWB', NULL, 28, 76, 77, 53000),
('tot-04', 'eng-epl-tot', 'Tosin Adarabioyo', 'England', 'ENG', 'CB', 'RB', NULL, 29, 77, 78, 61000),
('tot-05', 'eng-epl-tot', 'Marcos Senesi', 'England', 'ENG', 'CB', 'LCB', 'RCB', 23, 79, 82, 77000),
('tot-06', 'eng-epl-tot', 'Jan Paul van Hecke', 'England', 'ENG', 'CB', 'RB', NULL, 33, 78, 79, 69000),
('tot-07', 'eng-epl-tot', 'Xavi Simons', 'England', 'ENG', 'CM', 'CDM', NULL, 23, 81, 84, 93000),
('tot-08', 'eng-epl-tot', 'Conor Gallagher', 'England', 'ENG', 'CAM', 'CM', NULL, 22, 77, 80, 61000),
('tot-09', 'eng-epl-tot', 'Richarlison', 'England', 'ENG', 'ST', 'LW', 'RW', 28, 82, 83, 101000),
('tot-10', 'eng-epl-tot', 'James Maddison', 'England', 'ENG', 'CDM', 'CM', NULL, 28, 84, 85, 117000),
('tot-11', 'eng-epl-tot', 'Mathys Tel', 'England', 'ENG', 'ST', NULL, NULL, 28, 79, 80, 77000),
('tot-13', 'eng-epl-tot', 'Destiny Udogie', 'England', 'ENG', 'CB', 'RB', NULL, 19, 78, 81, 69000),
('tot-14', 'eng-epl-tot', 'Archie Gray', 'England', 'ENG', 'CM', 'CDM', NULL, 28, 84, 85, 117000),
('tot-15', 'eng-epl-tot', 'Lucas Bergvall', 'England', 'ENG', 'CM', 'CDM', NULL, 31, 77, 78, 61000),
('tot-16', 'eng-epl-tot', 'Sandro Tonali', 'England', 'ENG', 'CDM', 'CM', NULL, 22, 80, 83, 85000),
('tot-17', 'eng-epl-tot', 'SÃ¡vio', 'England', 'ENG', 'RW', 'ST', NULL, 25, 82, 83, 101000),
('tot-18', 'eng-epl-tot', 'Mateus Fernandes', 'England', 'ENG', 'CAM', 'CM', NULL, 33, 83, 84, 109000),
('tot-19', 'eng-epl-tot', 'Dominic Solanke', 'England', 'ENG', 'ST', 'LW', 'RW', 24, 84, 85, 117000),
('tot-20', 'eng-epl-tot', 'Mohammed Kudus', 'England', 'ENG', 'RW', 'ST', NULL, 33, 79, 80, 77000),
('tot-21', 'eng-epl-tot', 'Dejan Kulusevski', 'England', 'ENG', 'ST', 'LW', 'RW', 32, 78, 79, 69000),
('tot-22', 'eng-epl-tot', 'Omar Marmoush', 'England', 'ENG', 'LW', 'RW', NULL, 19, 83, 86, 109000),
('tot-23', 'eng-epl-tot', 'Pedro Porro', 'England', 'ENG', 'CB', 'LCB', 'RCB', 32, 77, 78, 61000),
('tot-27', 'eng-epl-tot', 'Mykhailo Mudryk', 'England', 'ENG', 'ST', NULL, NULL, 32, 83, 84, 109000),
('tot-28', 'eng-epl-tot', 'Wilson Odobert', 'England', 'ENG', 'RW', 'ST', NULL, 25, 77, 78, 61000),
('tot-30', 'eng-epl-tot', 'Rodrigo Bentancur', 'England', 'ENG', 'CAM', 'CM', NULL, 24, 77, 78, 61000),
('tot-31', 'eng-epl-tot', 'AntonÃ­n KinskÃ½', 'England', 'ENG', 'GK', NULL, NULL, 22, 81, 84, 93000),
('tot-33', 'eng-epl-tot', 'Ben Davies', 'England', 'ENG', 'RB', 'RWB', NULL, 26, 83, 84, 109000),
('tot-37', 'eng-epl-tot', 'Micky van de Ven', 'England', 'ENG', 'RB', 'RWB', NULL, 33, 79, 80, 77000),
('tot-39', 'eng-epl-tot', 'Martin DÃºbravka', 'England', 'ENG', 'GK', NULL, NULL, 33, 77, 78, 61000),
('tot-40', 'eng-epl-tot', 'Brandon Austin', 'England', 'ENG', 'GK', NULL, NULL, 21, 76, 79, 53000);

