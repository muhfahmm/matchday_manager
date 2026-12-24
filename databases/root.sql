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

-- ============================================================
-- Seed Data: Arsenal Players (eng-epl-ars)
-- Source: databases/players/players.sql
-- ============================================================

INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, primary_position, secondary_position, tertiary_position, age, ovr, pot, wage) VALUES
('ars-01', 'eng-epl-ars', 'David Raya', 'Spain', 'ESP', 'GK', NULL, NULL, 30, 86, 87, 130000),
('ars-02', 'eng-epl-ars', 'William Saliba', 'France', 'FRA', 'CB', 'LCB', 'RCB', 25, 88, 91, 210000),
('ars-03', 'eng-epl-ars', 'Cristhian Mosquera', 'Spain', 'ESP', 'RB', 'RWB', NULL, 22, 80, 87, 75000),
('ars-04', 'eng-epl-ars', 'Ben White', 'England', 'ENG', 'RB', 'CB', NULL, 28, 84, 85, 160000),
('ars-05', 'eng-epl-ars', 'Piero Hincapié', 'Ecuador', 'ECU', 'CB', 'LB', NULL, 24, 83, 87, 120000),
('ars-06', 'eng-epl-ars', 'Gabriel Magalhães', 'Brazil', 'BRA', 'CB', 'LCB', 'RCB', 28, 87, 88, 180000),
('ars-07', 'eng-epl-ars', 'Bukayo Saka', 'England', 'ENG', 'RW', 'RM', 'LB', 25, 89, 92, 260000),
('ars-08', 'eng-epl-ars', 'Martin Ødegaard', 'Norway', 'NOR', 'CAM', 'CM', NULL, 27, 89, 90, 250000),
('ars-10', 'eng-epl-ars', 'Eberechi Eze', 'England', 'ENG', 'CAM', 'LW', 'CM', 28, 84, 85, 150000),
('ars-12', 'eng-epl-ars', 'Jurriën Timber', 'Netherlands', 'NED', 'RB', 'LB', 'CB', 25, 84, 88, 145000),
('ars-13', 'eng-epl-ars', 'Kepa Arrizabalaga', 'Spain', 'ESP', 'GK', NULL, NULL, 31, 81, 81, 110000),
('ars-14', 'eng-epl-ars', 'Viktor Gyökeres', 'Sweden', 'SWE', 'ST', 'LW', NULL, 28, 87, 88, 220000),
('ars-15', 'eng-epl-ars', 'Ezri Konsa', 'England', 'ENG', 'RB', 'RWB', NULL, 28, 83, 84, 130000),
('ars-17', 'eng-epl-ars', 'Christos Tzolis', 'Greece', 'GRE', 'RW', 'ST', NULL, 24, 79, 85, 70000),
('ars-20', 'eng-epl-ars', 'Noni Madueke', 'England', 'ENG', 'LW', 'RW', NULL, 24, 81, 86, 105000),
('ars-23', 'eng-epl-ars', 'Mikel Merino', 'Spain', 'ESP', 'CM', 'CDM', 'CAM', 30, 84, 84, 140000),
('ars-29', 'eng-epl-ars', 'Kai Havertz', 'Germany', 'GER', 'ST', 'CF', 'CAM', 27, 85, 86, 230000),
('ars-30', 'eng-epl-ars', 'Illan Meslier', 'France', 'FRA', 'GK', NULL, NULL, 26, 79, 83, 80000),
('ars-33', 'eng-epl-ars', 'Riccardo Calafiori', 'Italy', 'ITA', 'LB', 'CB', NULL, 24, 83, 88, 135000),
('ars-36', 'eng-epl-ars', 'Martín Zubimendi', 'Spain', 'ESP', 'CDM', 'CM', NULL, 27, 85, 87, 170000),
('ars-39', 'eng-epl-ars', 'Bruno Guimarães', 'Brazil', 'BRA', 'CM', 'CDM', NULL, 28, 87, 88, 210000),
('ars-41', 'eng-epl-ars', 'Declan Rice', 'England', 'ENG', 'CDM', 'CM', 'CB', 27, 88, 90, 250000),
('ars-49', 'eng-epl-ars', 'Myles Lewis-Skelly', 'England', 'ENG', 'LB', 'CM', 'CDM', 20, 79, 88, 65000);

-- ============================================================
-- Seed Data: Aston Villa (eng-epl-avl)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, primary_position, secondary_position, tertiary_position, age, ovr, pot, wage) VALUES
('avl-01', 'eng-epl-avl', 'Zion Suzuki', 'Japan', 'JPN', 'GK', NULL, NULL, 24, 79, 85, 65000),
('avl-02', 'eng-epl-avl', 'Matty Cash', 'Poland', 'POL', 'CB', 'LCB', 'RCB', 29, 80, 81, 95000),
('avl-03', 'eng-epl-avl', 'Victor Lindelöf', 'Sweden', 'SWE', 'LB', 'LWB', NULL, 32, 79, 79, 100000),
('avl-04', 'eng-epl-avl', 'Taylor Harwood-Bellis', 'England', 'ENG', 'CB', 'LCB', 'RCB', 24, 78, 83, 60000),
('avl-05', 'eng-epl-avl', 'Tyrone Mings', 'England', 'ENG', 'LB', 'LWB', NULL, 33, 79, 79, 90000),
('avl-06', 'eng-epl-avl', 'Ross Barkley', 'England', 'ENG', 'CM', 'CAM', 'LM', 32, 78, 78, 85000),
('avl-07', 'eng-epl-avl', 'John McGinn', 'Scotland', 'SCO', 'CDM', 'CM', NULL, 31, 82, 82, 120000),
('avl-08', 'eng-epl-avl', 'Boubacar Kamara', 'France', 'FRA', 'CM', 'CAM', 'LM', 26, 83, 86, 130000),
('avl-10', 'eng-epl-avl', 'Emiliano Buendía', 'Argentina', 'ARG', 'CAM', 'CM', NULL, 29, 80, 81, 95000),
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
('avl-35', 'eng-epl-avl', 'João Gomes', 'Brazil', 'BRA', 'CDM', 'CM', NULL, 25, 82, 86, 115000),
('avl-39', 'eng-epl-avl', 'Brian Madjo', 'England', 'ENG', 'LW', 'RW', NULL, 19, 71, 82, 20000),
('avl-40', 'eng-epl-avl', 'Marco Bizot', 'Netherlands', 'NED', 'GK', NULL, NULL, 35, 77, 77, 50000),
('avl-42', 'eng-epl-avl', 'James Wright', 'England', 'ENG', 'GK', NULL, NULL, 21, 70, 79, 18000),
('avl-44', 'eng-epl-avl', 'Johan Manzambi', 'Switzerland', 'SUI', 'CM', 'CAM', 'LM', 20, 73, 83, 28000),
('avl-47', 'eng-epl-avl', 'Alysson', 'Brazil', 'BRA', 'ST', 'LW', 'RW', 20, 74, 84, 32000),
('avl-48', 'eng-epl-avl', 'Modou Kéba Cissé', 'Senegal', 'SEN', 'CB', 'RB', NULL, 20, 72, 82, 22000),
('avl-53', 'eng-epl-avl', 'George Hemmings', 'England', 'ENG', 'CM', 'CDM', NULL, 19, 70, 80, 18000);

-- ============================================================
-- Seed Data: Bournemouth (eng-epl-bou)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, primary_position, secondary_position, tertiary_position, age, ovr, pot, wage) VALUES
('bou-01', 'eng-epl-bou', 'Đorđe Petrović', 'Serbia', 'SRB', 'GK', NULL, NULL, 26, 80, 84, 75000),
('bou-02', 'eng-epl-bou', 'Julián Araujo', 'Mexico', 'MEX', 'LB', 'LWB', NULL, 25, 76, 81, 50000),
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
('bou-14', 'eng-epl-bou', 'António Silva', 'Portugal', 'POR', 'CB', 'LCB', 'RCB', 22, 82, 88, 105000),
('bou-15', 'eng-epl-bou', 'Adam Smith', 'England', 'ENG', 'LB', 'LWB', NULL, 35, 74, 74, 45000),
('bou-16', 'eng-epl-bou', 'Marcus Tavernier', 'England', 'ENG', 'CM', 'CDM', NULL, 27, 78, 80, 72000),
('bou-17', 'eng-epl-bou', 'Fraser Forster', 'England', 'ENG', 'GK', NULL, NULL, 38, 73, 73, 35000),
('bou-18', 'eng-epl-bou', 'Bafodé Diakité', 'France', 'FRA', 'LB', 'LWB', NULL, 25, 80, 84, 80000),
('bou-19', 'eng-epl-bou', 'Justin Kluivert', 'Netherlands', 'NED', 'ST', 'LW', 'RW', 27, 80, 82, 85000),
('bou-20', 'eng-epl-bou', 'Michele Di Gregorio', 'Italy', 'ITA', 'GK', NULL, NULL, 29, 82, 83, 95000),
('bou-21', 'eng-epl-bou', 'Amine Adli', 'Morocco', 'MAR', 'CM', 'CDM', NULL, 26, 79, 82, 75000),
('bou-22', 'eng-epl-bou', 'Eli Junior Kroupi', 'France', 'FRA', 'ST', 'LW', 'RW', 20, 76, 86, 45000),
('bou-24', 'eng-epl-bou', 'Juanlu Sánchez', 'Spain', 'ESP', 'RB', 'RWB', NULL, 23, 78, 84, 60000),
('bou-27', 'eng-epl-bou', 'Alex Tóth', 'Hungary', 'HUN', 'CAM', 'CM', NULL, 20, 73, 82, 30000),
('bou-28', 'eng-epl-bou', 'Max Aarons', 'England', 'ENG', 'LB', 'LWB', NULL, 26, 76, 79, 55000),
('bou-29', 'eng-epl-bou', 'Daniel Jebbison', 'Canada', 'CAN', 'ST', NULL, NULL, 23, 73, 80, 32000),
('bou-30', 'eng-epl-bou', 'Álvaro Rodríguez', 'Uruguay', 'URU', 'LW', 'RW', NULL, 22, 74, 82, 38000),
('bou-37', 'eng-epl-bou', 'Rayan', 'Brazil', 'BRA', 'ST', 'LW', 'RW', 20, 75, 85, 40000),
('bou-44', 'eng-epl-bou', 'Veljko Milosavljević', 'Serbia', 'SRB', 'LB', 'LWB', NULL, 19, 72, 82, 24000);

-- ============================================================
-- Seed Data: Brentford (eng-epl-bre)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, primary_position, secondary_position, tertiary_position, age, ovr, pot, wage) VALUES
('bre-01', 'eng-epl-bre', 'Caoimhín Kelleher', 'Republic of Ireland', 'IRL', 'GK', NULL, NULL, 27, 81, 84, 85000),
('bre-02', 'eng-epl-bre', 'Aaron Hickey', 'Scotland', 'SCO', 'CB', 'LCB', 'RCB', 23, 78, 81, 65000),
('bre-03', 'eng-epl-bre', 'Rico Henry', 'Jamaica', 'JAM', 'LB', 'LWB', NULL, 29, 78, 79, 70000),
('bre-04', 'eng-epl-bre', 'Sepp van den Berg', 'Netherlands', 'NED', 'RB', 'RWB', NULL, 31, 81, 82, 89000),
('bre-06', 'eng-epl-bre', 'Yehor Yarmolyuk', 'Ukraine', 'UKR', 'CAM', 'CM', NULL, 22, 76, 84, 48000),
('bre-07', 'eng-epl-bre', 'Kevin Schade', 'Germany', 'GER', 'ST', 'LW', 'RW', 24, 78, 83, 70000),
('bre-08', 'eng-epl-bre', 'Mathias Jensen', 'Denmark', 'DEN', 'CM', 'CAM', 'LM', 30, 78, 78, 75000),
('bre-09', 'eng-epl-bre', 'Igor Thiago', 'Brazil', 'BRA', 'LW', 'RW', NULL, 25, 79, 83, 80000),
('bre-10', 'eng-epl-bre', 'Josh Dasilva', 'England', 'ENG', 'CDM', 'CM', NULL, 27, 75, 77, 55000),
('bre-11', 'eng-epl-bre', 'Dango Ouattara', 'Burkina Faso', 'BFA', 'RW', 'ST', NULL, 24, 79, 83, 75000),
('bre-12', 'eng-epl-bre', 'Hákon Valdimarsson', 'Iceland', 'ISL', 'GK', NULL, NULL, 24, 74, 80, 35000),
('bre-13', 'eng-epl-bre', 'Callum Wilson', 'England', 'ENG', 'ST', NULL, NULL, 34, 77, 77, 80000),
('bre-14', 'eng-epl-bre', 'Fábio Carvalho', 'Portugal', 'POR', 'CDM', 'CM', NULL, 24, 77, 82, 65000),
('bre-17', 'eng-epl-bre', 'Antoni Milambo', 'Netherlands', 'NED', 'CM', 'CAM', 'LM', 21, 76, 85, 45000),
('bre-18', 'eng-epl-bre', 'Mamadou Sangaré', 'Mali', 'MLI', 'CAM', 'CM', NULL, 24, 75, 81, 42000),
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
('bha-13', 'eng-epl-bha', 'Pascal Groß', 'Germany', 'GER', 'CM', 'CAM', 'LM', 35, 79, 79, 85000),
('bha-14', 'eng-epl-bha', 'Chema Andrés', 'Spain', 'ESP', 'CDM', 'CM', NULL, 21, 74, 83, 35000),
('bha-15', 'eng-epl-bha', 'Ibrahim Osman', 'Ghana', 'GHA', 'CM', 'CDM', NULL, 21, 75, 83, 42000),
('bha-19', 'eng-epl-bha', 'Charalampos Kostoulas', 'Greece', 'GRE', 'ST', NULL, NULL, 19, 74, 85, 32000),
('bha-20', 'eng-epl-bha', 'Costinha', 'Portugal', 'POR', 'CB', 'LCB', 'RCB', 26, 77, 80, 58000),
('bha-21', 'eng-epl-bha', 'Olivier Boscagli', 'France', 'FRA', 'CB', 'RB', NULL, 28, 79, 80, 75000),
('bha-23', 'eng-epl-bha', 'Jason Steele', 'England', 'ENG', 'GK', NULL, NULL, 36, 74, 74, 40000),
('bha-24', 'eng-epl-bha', 'Ferdi Kadıoğlu', 'Turkey', 'TUR', 'RB', 'RWB', NULL, 26, 80, 83, 85000),
('bha-25', 'eng-epl-bha', 'Diego Gómez', 'Paraguay', 'PAR', 'CM', 'CDM', NULL, 23, 78, 84, 65000),
('bha-26', 'eng-epl-bha', 'Yasin Ayari', 'Sweden', 'SWE', 'CM', 'CAM', 'LM', 22, 76, 82, 50000),
('bha-27', 'eng-epl-bha', 'Mats Wieffer', 'Netherlands', 'NED', 'CB', 'LCB', 'RCB', 26, 80, 83, 85000),
('bha-28', 'eng-epl-bha', 'Evan Ferguson', 'Republic of Ireland', 'IRL', 'LW', 'RW', NULL, 21, 78, 85, 70000),
('bha-29', 'eng-epl-bha', 'Maxim De Cuyper', 'Belgium', 'BEL', 'RB', 'RWB', NULL, 25, 80, 84, 80000),
('bha-30', 'eng-epl-bha', 'Michael Svoboda', 'Austria', 'AUT', 'LB', 'LWB', NULL, 27, 75, 77, 45000),
('bha-33', 'eng-epl-bha', 'Matt O''Riley', 'Denmark', 'DEN', 'CDM', 'CM', NULL, 25, 80, 83, 85000),
('bha-35', 'eng-epl-bha', 'Malick Yalcouyé', 'Ivory Coast', 'CIV', 'CDM', 'CM', NULL, 20, 74, 84, 32000),
('bha-36', 'eng-epl-bha', 'Zadok Yohanna', 'Nigeria', 'NGA', 'CDM', 'CM', NULL, 20, 71, 80, 22000),
('bha-38', 'eng-epl-bha', 'Tom McGill', 'Canada', 'CAN', 'GK', NULL, NULL, 26, 70, 74, 20000),
('bha-39', 'eng-epl-bha', 'Femi Azeez', 'Nigeria', 'NGA', 'CM', 'CDM', NULL, 25, 74, 77, 38000),
('bha-44', 'eng-epl-bha', 'Luka Vušković', 'Croatia', 'CRO', 'CB', 'LCB', 'RCB', 19, 76, 87, 45000);

-- ============================================================
-- Seed Data: Chelsea (eng-epl-che)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, primary_position, secondary_position, tertiary_position, age, ovr, pot, wage) VALUES
('che-01', 'eng-epl-che', 'Emiliano Martínez', 'Argentina', 'ARG', 'GK', NULL, NULL, 34, 86, 86, 170000),
('che-02', 'eng-epl-che', 'Marco Palestra', 'Italy', 'ITA', 'CB', 'RB', NULL, 21, 76, 84, 50000),
('che-03', 'eng-epl-che', 'Wesley Fofana', 'France', 'FRA', 'CB', 'LCB', 'RCB', 25, 82, 86, 150000),
('che-04', 'eng-epl-che', 'Valentín Barco', 'Argentina', 'ARG', 'CM', 'CAM', 'LM', 22, 78, 85, 70000),
('che-05', 'eng-epl-che', 'Maxence Lacroix', 'France', 'FRA', 'CB', 'RB', NULL, 26, 81, 84, 115000),
('che-06', 'eng-epl-che', 'Levi Colwill', 'England', 'ENG', 'RB', 'RWB', NULL, 23, 83, 88, 140000),
('che-07', 'eng-epl-che', 'Pedro Neto', 'Portugal', 'POR', 'ST', NULL, NULL, 26, 83, 86, 150000),
('che-09', 'eng-epl-che', 'João Pedro', 'Brazil', 'BRA', 'LW', 'RW', NULL, 24, 82, 86, 130000),
('che-10', 'eng-epl-che', 'Cole Palmer', 'England', 'ENG', 'CAM', 'CF', 'RW', 24, 88, 92, 230000),
('che-11', 'eng-epl-che', 'Jamie Gittens', 'England', 'ENG', 'ST', 'LW', 'RW', 22, 81, 88, 110000),
('che-14', 'eng-epl-che', 'Jordan Henderson', 'England', 'ENG', 'CM', 'CAM', 'LM', 36, 77, 77, 90000),
('che-17', 'eng-epl-che', 'Morgan Rogers', 'England', 'ENG', 'CAM', 'CM', NULL, 24, 82, 87, 120000),
('che-18', 'eng-epl-che', 'Danny Welbeck', 'England', 'ENG', 'ST', NULL, NULL, 35, 77, 77, 75000),
('che-21', 'eng-epl-che', 'Jorrel Hato', 'Netherlands', 'NED', 'LB', 'LWB', NULL, 20, 80, 88, 90000),
('che-22', 'eng-epl-che', 'Emmanuel Emegha', 'Netherlands', 'NED', 'ST', 'LW', 'RW', 23, 78, 84, 70000),
('che-23', 'eng-epl-che', 'Geovany Quenda', 'Portugal', 'POR', 'ST', NULL, NULL, 19, 78, 88, 65000),
('che-24', 'eng-epl-che', 'Reece James', 'England', 'ENG', 'RB', 'RWB', 'CDM', 26, 84, 86, 200000),
('che-25', 'eng-epl-che', 'Moisés Caicedo', 'Ecuador', 'ECU', 'CDM', 'CM', 'RB', 24, 86, 89, 190000),
('che-27', 'eng-epl-che', 'Malo Gusto', 'France', 'FRA', 'CB', 'LCB', 'RCB', 23, 82, 86, 120000),
('che-28', 'eng-epl-che', 'Teddy Sharman-Lowe', 'England', 'ENG', 'GK', NULL, NULL, 23, 71, 78, 25000),
('che-29', 'eng-epl-che', 'Pep Chavarría', 'Spain', 'ESP', 'CB', 'LCB', 'RCB', 28, 76, 77, 55000),
('che-30', 'eng-epl-che', 'Aarón Anselmino', 'Argentina', 'ARG', 'RB', 'RWB', NULL, 21, 76, 85, 48000),
('che-31', 'eng-epl-che', 'Reggie Watson', 'England', 'ENG', 'CM', 'CDM', NULL, 19, 70, 81, 20000),
('che-32', 'eng-epl-che', 'Mahdi Nicoll-Jazuli', 'England', 'ENG', 'CM', 'CDM', NULL, 19, 69, 80, 18000),
('che-34', 'eng-epl-che', 'Josh Acheampong', 'England', 'ENG', 'CB', 'RB', NULL, 20, 75, 84, 42000),
('che-37', 'eng-epl-che', 'Olutayo Subuloye', 'England', 'ENG', 'RB', 'RWB', NULL, 19, 70, 80, 20000),
('che-39', 'eng-epl-che', 'Mike Penders', 'Belgium', 'BEL', 'GK', NULL, NULL, 21, 75, 85, 40000),
('che-41', 'eng-epl-che', 'Estêvão', 'Brazil', 'BRA', 'LW', 'RW', NULL, 19, 80, 90, 95000),
('che-44', 'eng-epl-che', 'Gabriel Slonina', 'United States', 'USA', 'GK', NULL, NULL, 22, 74, 82, 35000),
('che-45', 'eng-epl-che', 'Roméo Lavia', 'Belgium', 'BEL', 'CAM', 'CM', NULL, 22, 80, 87, 110000);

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
('cov-24', 'eng-epl-cov', 'Aurèle Amenda', 'Switzerland', 'SUI', 'CB', 'RB', NULL, 23, 75, 81, 42000),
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
('cry-07', 'eng-epl-cry', 'Ismaïla Sarr', 'England', 'ENG', 'LW', 'RW', NULL, 21, 76, 79, 49000),
('cry-08', 'eng-epl-cry', 'Jefferson Lerma', 'England', 'ENG', 'CM', 'CDM', NULL, 19, 81, 84, 89000),
('cry-09', 'eng-epl-cry', 'Eddie Nketiah', 'England', 'ENG', 'ST', NULL, NULL, 30, 81, 82, 89000),
('cry-10', 'eng-epl-cry', 'Yéremy Pino', 'England', 'ENG', 'ST', NULL, NULL, 32, 81, 82, 89000),
('cry-11', 'eng-epl-cry', 'Dwight McNeil', 'England', 'ENG', 'RW', 'ST', NULL, 21, 76, 79, 49000),
('cry-12', 'eng-epl-cry', 'Zavier Gozo', 'England', 'ENG', 'RW', 'ST', NULL, 23, 78, 81, 65000),
('cry-14', 'eng-epl-cry', 'Jean-Philippe Mateta', 'England', 'ENG', 'RW', 'ST', NULL, 26, 76, 77, 49000),
('cry-17', 'eng-epl-cry', 'Takehiro Tomiyasu', 'England', 'ENG', 'CB', 'LCB', 'RCB', 30, 77, 78, 57000),
('cry-18', 'eng-epl-cry', 'Daichi Kamada', 'England', 'ENG', 'CM', 'CDM', NULL, 19, 74, 77, 33000),
('cry-19', 'eng-epl-cry', 'Will Hughes', 'England', 'ENG', 'CM', 'CDM', NULL, 20, 78, 81, 65000),
('cry-20', 'eng-epl-cry', 'Adam Wharton', 'England', 'ENG', 'CM', 'CAM', 'LM', 24, 78, 79, 65000),
('cry-21', 'eng-epl-cry', 'Honest Ahanor', 'England', 'ENG', 'CB', 'LCB', 'RCB', 24, 78, 79, 65000),
('cry-22', 'eng-epl-cry', 'Jørgen Strand Larsen', 'England', 'ENG', 'ST', NULL, NULL, 19, 76, 79, 49000),
('cry-23', 'eng-epl-cry', 'Quinten Timber', 'England', 'ENG', 'CAM', 'CM', NULL, 24, 79, 80, 73000),
('cry-24', 'eng-epl-cry', 'Darío Osorio', 'England', 'ENG', 'ST', NULL, NULL, 33, 74, 75, 33000),
('cry-25', 'eng-epl-cry', 'Anan Khalaili', 'England', 'ENG', 'LB', 'LWB', NULL, 26, 82, 83, 97000),
('cry-26', 'eng-epl-cry', 'Chris Richards', 'England', 'ENG', 'CB', 'RB', NULL, 26, 77, 78, 57000),
('cry-28', 'eng-epl-cry', 'Cheick Doucouré', 'England', 'ENG', 'CDM', 'CM', NULL, 28, 81, 82, 89000),
('cry-29', 'eng-epl-cry', 'Evann Guessand', 'England', 'ENG', 'ST', 'LW', 'RW', 26, 76, 77, 49000),
('cry-30', 'eng-epl-cry', 'Óscar Mingueza', 'England', 'ENG', 'CB', 'LCB', 'RCB', 31, 74, 75, 33000),
('cry-31', 'eng-epl-cry', 'Remi Matthews', 'England', 'ENG', 'GK', NULL, NULL, 23, 82, 85, 97000),
('cry-33', 'eng-epl-cry', 'Ben Chilwell', 'England', 'ENG', 'LB', 'LWB', NULL, 31, 79, 80, 73000),
('cry-44', 'eng-epl-cry', 'Walter Benítez', 'England', 'ENG', 'GK', NULL, NULL, 21, 82, 85, 97000);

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
('eve-23', 'eng-epl-eve', 'Christian Nørgaard', 'England', 'ENG', 'CM', 'CDM', NULL, 30, 75, 76, 41000),
('eve-24', 'eng-epl-eve', 'Charly Alcaraz', 'England', 'ENG', 'CAM', 'CM', NULL, 28, 76, 77, 49000),
('eve-30', 'eng-epl-eve', 'Hayden Hackney', 'England', 'ENG', 'CM', 'CDM', NULL, 31, 74, 75, 33000),
('eve-31', 'eng-epl-eve', 'Tom King', 'England', 'ENG', 'GK', NULL, NULL, 24, 82, 83, 97000),
('eve-34', 'eng-epl-eve', 'Merlin Röhl', 'England', 'ENG', 'CM', 'CDM', NULL, 23, 77, 80, 57000),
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
('ful-07', 'eng-epl-ful', 'Gonzalo García', 'England', 'ENG', 'ST', NULL, NULL, 32, 82, 83, 97000),
('ful-08', 'eng-epl-ful', 'César Palacios', 'England', 'ENG', 'CM', 'CAM', 'LM', 28, 76, 77, 49000),
('ful-09', 'eng-epl-ful', 'Rodrigo Muniz', 'England', 'ENG', 'ST', NULL, NULL, 20, 78, 81, 65000),
('ful-10', 'eng-epl-ful', 'Tom Cairney', 'England', 'ENG', 'CM', 'CDM', NULL, 24, 81, 82, 89000),
('ful-11', 'eng-epl-ful', 'Kevin', 'England', 'ENG', 'ST', NULL, NULL, 25, 79, 80, 73000),
('ful-14', 'eng-epl-ful', 'Oscar Bobb', 'England', 'ENG', 'ST', NULL, NULL, 22, 75, 78, 41000),
('ful-15', 'eng-epl-ful', 'Hugo Larsson', 'England', 'ENG', 'CM', 'CAM', 'LM', 28, 81, 82, 89000),
('ful-16', 'eng-epl-ful', 'Sander Berge', 'England', 'ENG', 'CM', 'CDM', NULL, 30, 82, 83, 97000),
('ful-17', 'eng-epl-ful', 'Alex Iwobi', 'England', 'ENG', 'CM', 'CAM', 'LM', 26, 80, 81, 81000),
('ful-18', 'eng-epl-ful', 'Jonah Kusi-Asare', 'England', 'ENG', 'ST', NULL, NULL, 24, 75, 76, 41000),
('ful-19', 'eng-epl-ful', 'Shea Charles', 'England', 'ENG', 'CM', 'CAM', 'LM', 25, 77, 78, 57000),
('ful-20', 'eng-epl-ful', 'Manuel Ángel', 'England', 'ENG', 'CDM', 'CM', NULL, 27, 77, 78, 57000),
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
('hul-14', 'eng-epl-hul', 'Jens Hjertø-Dahl', 'England', 'ENG', 'CAM', 'CM', NULL, 33, 79, 80, 73000),
('hul-15', 'eng-epl-hul', 'John Egan', 'England', 'ENG', 'LB', 'LWB', NULL, 24, 80, 81, 81000),
('hul-17', 'eng-epl-hul', 'Paddy McNair', 'England', 'ENG', 'RB', 'RWB', NULL, 20, 76, 79, 49000),
('hul-18', 'eng-epl-hul', 'Brooke Norton-Cuffy', 'England', 'ENG', 'LB', 'LWB', NULL, 32, 81, 82, 89000),
('hul-19', 'eng-epl-hul', 'Konstantinos Tzolakis', 'England', 'ENG', 'GK', NULL, NULL, 28, 75, 76, 41000),
('hul-20', 'eng-epl-hul', 'Óscar Zambrano', 'England', 'ENG', 'CAM', 'CM', NULL, 25, 74, 75, 33000),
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
('hul-33', 'eng-epl-hul', 'Abdülkadir Ömür', 'England', 'ENG', 'CAM', 'CM', NULL, 24, 77, 78, 57000),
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
('ips-04', 'eng-epl-ips', 'Cédric Kipré', 'England', 'ENG', 'RB', 'RWB', NULL, 27, 76, 77, 49000),
('ips-05', 'eng-epl-ips', 'Azor Matusiwa', 'England', 'ENG', 'CM', 'CAM', 'LM', 26, 82, 83, 97000),
('ips-06', 'eng-epl-ips', 'Issa Diop', 'England', 'ENG', 'CB', 'LCB', 'RCB', 24, 77, 78, 57000),
('ips-07', 'eng-epl-ips', 'Abdul Fatawu', 'England', 'ENG', 'ST', NULL, NULL, 29, 75, 76, 41000),
('ips-08', 'eng-epl-ips', 'Sindre Walle Egeli', 'England', 'ENG', 'LW', 'RW', NULL, 28, 81, 82, 89000),
('ips-09', 'eng-epl-ips', 'Zian Flemming', 'England', 'ENG', 'ST', 'LW', 'RW', 26, 75, 76, 41000),
('ips-10', 'eng-epl-ips', 'Julio Enciso', 'England', 'ENG', 'LW', 'RW', NULL, 22, 75, 78, 41000),
('ips-11', 'eng-epl-ips', 'Jaden Philogene', 'England', 'ENG', 'ST', NULL, NULL, 26, 79, 80, 73000),
('ips-12', 'eng-epl-ips', 'Florentino Luís', 'England', 'ENG', 'CM', 'CAM', 'LM', 25, 79, 80, 73000),
('ips-14', 'eng-epl-ips', 'Jack Taylor', 'England', 'ENG', 'CM', 'CAM', 'LM', 19, 74, 77, 33000),
('ips-19', 'eng-epl-ips', 'Emersonn', 'England', 'ENG', 'LW', 'RW', NULL, 26, 79, 80, 73000),
('ips-20', 'eng-epl-ips', 'Kasey McAteer', 'England', 'ENG', 'LW', 'RW', NULL, 31, 79, 80, 73000),
('ips-23', 'eng-epl-ips', 'Saša Lukić', 'England', 'ENG', 'CM', 'CAM', 'LM', 31, 79, 80, 73000),
('ips-24', 'eng-epl-ips', 'Jacob Greaves', 'England', 'ENG', 'CB', 'RB', NULL, 33, 79, 80, 73000),
('ips-25', 'eng-epl-ips', 'Exequiel Palacios', 'England', 'ENG', 'CM', 'CAM', 'LM', 28, 76, 77, 49000),
('ips-26', 'eng-epl-ips', 'Dara O''Shea', 'England', 'ENG', 'LB', 'LWB', NULL, 20, 79, 82, 73000),
('ips-27', 'eng-epl-ips', 'David Button', 'England', 'ENG', 'GK', NULL, NULL, 20, 81, 84, 89000),
('ips-28', 'eng-epl-ips', 'Christian Walton', 'England', 'ENG', 'GK', NULL, NULL, 29, 74, 75, 33000),
('ips-29', 'eng-epl-ips', 'Chuba Akpom', 'England', 'ENG', 'RW', 'ST', NULL, 24, 75, 76, 41000),
('ips-32', 'eng-epl-ips', 'Marcelino Núñez', 'England', 'ENG', 'CM', 'CAM', 'LM', 27, 79, 80, 73000),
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
('lee-05', 'eng-epl-lee', 'Tarik Muharemović', 'England', 'ENG', 'CB', 'LCB', 'RCB', 22, 80, 83, 81000),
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
('lee-23', 'eng-epl-lee', 'Jean-Mattéo Bahoya', 'England', 'ENG', 'ST', NULL, NULL, 32, 81, 82, 89000),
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
('liv-05', 'eng-epl-liv', 'Jérémy Jacquet', 'England', 'ENG', 'CB', 'RB', NULL, 24, 80, 81, 81000),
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
('liv-23', 'eng-epl-liv', 'Víctor Muñoz', 'England', 'ENG', 'ST', 'LW', 'RW', 25, 80, 81, 81000),
('liv-25', 'eng-epl-liv', 'Giorgi Mamardashvili', 'England', 'ENG', 'GK', NULL, NULL, 31, 77, 78, 57000),
('liv-28', 'eng-epl-liv', 'Freddie Woodman', 'England', 'ENG', 'GK', NULL, NULL, 24, 81, 82, 89000),
('liv-29', 'eng-epl-liv', 'Bradley Barcola', 'England', 'ENG', 'ST', 'LW', 'RW', 31, 75, 76, 41000),
('liv-30', 'eng-epl-liv', 'Jeremie Frimpong', 'Netherlands', 'NED', 'RWB', 'RB', 'RW', 21, 76, 79, 49000),
('liv-33', 'eng-epl-liv', 'Ronald Araújo', 'Uruguay', 'URU', 'CB', 'LCB', 'RCB', 25, 79, 80, 73000),
('liv-38', 'eng-epl-liv', 'Ryan Gravenberch', 'Netherlands', 'NED', 'CDM', 'CM', NULL, 29, 82, 83, 97000),
('liv-42', 'eng-epl-liv', 'Trey Nyoni', 'England', 'ENG', 'CM', 'CDM', NULL, 26, 80, 81, 81000),
('liv-53', 'eng-epl-liv', 'James McConnell', 'England', 'ENG', 'CM', 'CAM', 'LM', 19, 79, 82, 73000),
('liv-56', 'eng-epl-liv', 'Vítězslav Jaroš', 'England', 'ENG', 'GK', NULL, NULL, 33, 74, 75, 33000),
('liv-73', 'eng-epl-liv', 'Rio Ngumoha', 'England', 'ENG', 'LW', 'RW', NULL, 26, 80, 81, 81000),
('liv-95', 'eng-epl-liv', 'Harvey Davies', 'England', 'ENG', 'GK', NULL, NULL, 27, 79, 80, 73000);

-- ============================================================
-- Seed Data: Manchester City (eng-epl-mci)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, primary_position, secondary_position, tertiary_position, age, ovr, pot, wage) VALUES
('mci-01', 'eng-epl-mci', 'Gianluigi Donnarumma', 'Italy', 'ITA', 'GK', NULL, NULL, 25, 75, 76, 41000),
('mci-03', 'eng-epl-mci', 'Rúben Dias', 'Portugal', 'POR', 'CB', 'LCB', 'RCB', 24, 75, 76, 41000),
('mci-05', 'eng-epl-mci', 'Elliot Anderson', 'England', 'ENG', 'CM', 'CDM', NULL, 32, 78, 79, 65000),
('mci-06', 'eng-epl-mci', 'Marc Guéhi', 'England', 'ENG', 'CB', 'LCB', 'RCB', 29, 79, 80, 73000),
('mci-07', 'eng-epl-mci', 'Iliman Ndiaye', 'Senegal', 'SEN', 'ST', 'LW', 'RW', 29, 74, 75, 33000),
('mci-08', 'eng-epl-mci', 'Mateo Kovačić', 'Croatia', 'CRO', 'CDM', 'CM', NULL, 26, 82, 83, 97000),
('mci-09', 'eng-epl-mci', 'Erling Haaland', 'Norway', 'NOR', 'ST', NULL, NULL, 28, 78, 79, 65000),
('mci-10', 'eng-epl-mci', 'Rayan Cherki', 'France', 'FRA', 'CM', 'CAM', 'LM', 32, 78, 79, 65000),
('mci-11', 'eng-epl-mci', 'Jérémy Doku', 'Belgium', 'BEL', 'LW', 'RW', NULL, 22, 82, 85, 97000),
('mci-13', 'eng-epl-mci', 'Marcus Bettinelli', 'England', 'ENG', 'GK', NULL, NULL, 33, 80, 81, 81000),
('mci-17', 'eng-epl-mci', 'Enzo Fernández', 'Argentina', 'ARG', 'CM', 'CAM', 'LM', 25, 82, 83, 97000),
('mci-21', 'eng-epl-mci', 'Rayan Aït-Nouri', 'Algeria', 'ALG', 'LB', 'LWB', NULL, 20, 77, 80, 57000),
('mci-22', 'eng-epl-mci', 'Vitor Reis', 'Brazil', 'BRA', 'CB', 'RB', NULL, 32, 76, 77, 49000),
('mci-24', 'eng-epl-mci', 'Joško Gvardiol', 'Croatia', 'CRO', 'LB', 'CB', NULL, 24, 82, 83, 97000),
('mci-27', 'eng-epl-mci', 'Matheus Nunes', 'Portugal', 'POR', 'RB', 'RWB', NULL, 22, 81, 84, 89000),
('mci-28', 'eng-epl-mci', 'Gerónimo Rulli', 'Argentina', 'ARG', 'GK', NULL, NULL, 22, 78, 81, 65000),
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
('mun-06', 'eng-epl-mun', 'Lisandro Martínez', 'Argentina', 'ARG', 'CB', 'RB', NULL, 24, 78, 79, 65000),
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
('mun-30', 'eng-epl-mun', 'Benjamin Šeško', 'Slovenia', 'SVN', 'RW', 'ST', NULL, 29, 78, 79, 65000),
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
('new-05', 'eng-epl-new', 'Fabian Schär', 'England', 'ENG', 'CB', 'LCB', 'RCB', 31, 82, 83, 97000),
('new-06', 'eng-epl-new', 'Nico González', 'England', 'ENG', 'CM', 'CDM', NULL, 30, 76, 77, 49000),
('new-07', 'eng-epl-new', 'Joelinton', 'England', 'ENG', 'ST', 'LW', 'RW', 27, 80, 81, 81000),
('new-08', 'eng-epl-new', 'Aladji Bamba', 'England', 'ENG', 'CM', 'CDM', NULL, 24, 79, 80, 73000),
('new-09', 'eng-epl-new', 'Yoane Wissa', 'England', 'ENG', 'ST', 'LW', 'RW', 19, 75, 78, 41000),
('new-10', 'eng-epl-new', 'William Osula', 'England', 'ENG', 'ST', 'LW', 'RW', 20, 78, 81, 65000),
('new-11', 'eng-epl-new', 'Harvey Barnes', 'England', 'ENG', 'ST', NULL, NULL, 26, 80, 81, 81000),
('new-12', 'eng-epl-new', 'Malick Thiaw', 'England', 'ENG', 'RB', 'RWB', NULL, 19, 75, 78, 41000),
('new-14', 'eng-epl-new', 'Sean Steur', 'England', 'ENG', 'CAM', 'CM', NULL, 26, 80, 81, 81000),
('new-17', 'eng-epl-new', 'Bazoumana Touré', 'England', 'ENG', 'ST', 'LW', 'RW', 20, 80, 83, 81000),
('new-19', 'eng-epl-new', 'Anthony Elanga', 'England', 'ENG', 'LW', 'RW', NULL, 31, 76, 77, 49000),
('new-20', 'eng-epl-new', 'M. Fernandez-Pardo', 'England', 'ENG', 'ST', NULL, NULL, 25, 78, 79, 65000),
('new-21', 'eng-epl-new', 'Lukáš Horníček', 'England', 'ENG', 'GK', NULL, NULL, 21, 75, 78, 41000),
('new-23', 'eng-epl-new', 'Jacob Murphy', 'England', 'ENG', 'CM', 'CDM', NULL, 20, 74, 77, 33000),
('new-24', 'eng-epl-new', 'Ewen Jaouen', 'England', 'ENG', 'GK', NULL, NULL, 24, 82, 83, 97000),
('new-28', 'eng-epl-new', 'Joe Willock', 'England', 'ENG', 'CDM', 'CM', NULL, 20, 79, 82, 73000),
('new-29', 'eng-epl-new', 'Mark Gillespie', 'England', 'ENG', 'GK', NULL, NULL, 21, 77, 80, 57000),
('new-33', 'eng-epl-new', 'Dan Burn', 'England', 'ENG', 'RB', 'RWB', NULL, 27, 77, 78, 57000),
('new-37', 'eng-epl-new', 'Amar Dedić', 'England', 'ENG', 'CB', 'RB', NULL, 24, 79, 80, 73000),
('new-41', 'eng-epl-new', 'Jacob Ramsey', 'England', 'ENG', 'CDM', 'CM', NULL, 31, 80, 81, 81000),
('new-67', 'eng-epl-new', 'Lewis Miley', 'England', 'ENG', 'CM', 'CAM', 'LM', 28, 77, 78, 57000);

-- ============================================================
-- Seed Data: Nottingham Forest (eng-epl-nfo)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, primary_position, secondary_position, tertiary_position, age, ovr, pot, wage) VALUES
('nfo-02', 'eng-epl-nfo', 'Ousmane Diomande', 'England', 'ENG', 'RB', 'RWB', NULL, 19, 75, 78, 41000),
('nfo-03', 'eng-epl-nfo', 'Neco Williams', 'England', 'ENG', 'LB', 'LWB', NULL, 20, 75, 78, 41000),
('nfo-05', 'eng-epl-nfo', 'Murillo', 'England', 'ENG', 'CB', 'LCB', 'RCB', 33, 75, 76, 41000),
('nfo-06', 'eng-epl-nfo', 'Ibrahim Sangaré', 'England', 'ENG', 'CM', 'CDM', NULL, 28, 81, 82, 89000),
('nfo-07', 'eng-epl-nfo', 'Callum Hudson-Odoi', 'England', 'ENG', 'LW', 'RW', NULL, 32, 76, 77, 49000),
('nfo-08', 'eng-epl-nfo', 'Nicolás Domínguez', 'England', 'ENG', 'CM', 'CAM', 'LM', 26, 81, 82, 89000),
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
('nfo-27', 'eng-epl-nfo', 'Daniel Muñoz', 'England', 'ENG', 'CB', 'LCB', 'RCB', 19, 77, 80, 57000),
('nfo-31', 'eng-epl-nfo', 'Nikola Milenković', 'England', 'ENG', 'CB', 'LCB', 'RCB', 25, 76, 77, 49000),
('nfo-33', 'eng-epl-nfo', 'Steven Benda', 'England', 'ENG', 'GK', NULL, NULL, 23, 80, 83, 81000),
('nfo-34', 'eng-epl-nfo', 'Ola Aina', 'England', 'ENG', 'LB', 'LWB', NULL, 31, 79, 80, 73000),
('nfo-37', 'eng-epl-nfo', 'Nicolò Savona', 'England', 'ENG', 'CB', 'LCB', 'RCB', 30, 76, 77, 49000);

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
('sun-28', 'eng-epl-sun', 'Enzo Le Fée', 'England', 'ENG', 'CM', 'CDM', NULL, 27, 76, 77, 49000),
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
('tot-17', 'eng-epl-tot', 'Sávio', 'England', 'ENG', 'RW', 'ST', NULL, 25, 82, 83, 101000),
('tot-18', 'eng-epl-tot', 'Mateus Fernandes', 'England', 'ENG', 'CAM', 'CM', NULL, 33, 83, 84, 109000),
('tot-19', 'eng-epl-tot', 'Dominic Solanke', 'England', 'ENG', 'ST', 'LW', 'RW', 24, 84, 85, 117000),
('tot-20', 'eng-epl-tot', 'Mohammed Kudus', 'England', 'ENG', 'RW', 'ST', NULL, 33, 79, 80, 77000),
('tot-21', 'eng-epl-tot', 'Dejan Kulusevski', 'England', 'ENG', 'ST', 'LW', 'RW', 32, 78, 79, 69000),
('tot-22', 'eng-epl-tot', 'Omar Marmoush', 'England', 'ENG', 'LW', 'RW', NULL, 19, 83, 86, 109000),
('tot-23', 'eng-epl-tot', 'Pedro Porro', 'England', 'ENG', 'CB', 'LCB', 'RCB', 32, 77, 78, 61000),
('tot-27', 'eng-epl-tot', 'Mykhailo Mudryk', 'England', 'ENG', 'ST', NULL, NULL, 32, 83, 84, 109000),
('tot-28', 'eng-epl-tot', 'Wilson Odobert', 'England', 'ENG', 'RW', 'ST', NULL, 25, 77, 78, 61000),
('tot-30', 'eng-epl-tot', 'Rodrigo Bentancur', 'England', 'ENG', 'CAM', 'CM', NULL, 24, 77, 78, 61000),
('tot-31', 'eng-epl-tot', 'Antonín Kinský', 'England', 'ENG', 'GK', NULL, NULL, 22, 81, 84, 93000),
('tot-33', 'eng-epl-tot', 'Ben Davies', 'England', 'ENG', 'RB', 'RWB', NULL, 26, 83, 84, 109000),
('tot-37', 'eng-epl-tot', 'Micky van de Ven', 'England', 'ENG', 'RB', 'RWB', NULL, 33, 79, 80, 77000),
('tot-39', 'eng-epl-tot', 'Martin Dúbravka', 'England', 'ENG', 'GK', NULL, NULL, 33, 77, 78, 61000),
('tot-40', 'eng-epl-tot', 'Brandon Austin', 'England', 'ENG', 'GK', NULL, NULL, 21, 76, 79, 53000);
