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
  training_facilities VARCHAR(64) NOT NULL,
  youth_facilities VARCHAR(64) NOT NULL,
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
  position VARCHAR(16) NOT NULL,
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
('eng-epl-ars', 'England', 'Premier League', 1, 'Arsenal', 'ARS', 85, 95000000, 'Emirates Stadium', '#EF0107', '#111827', '#1E3A8A', 'Title Challengers', 'Predicted to finish 2nd', 'London', 'Continental', 1886, 'The Gunners', 'high', 'high', 'Professional', 'Loves the club', 'Rich', '60,704 all-seater', 'high', 'high', 'FA Cup | Carabao Cup', 'Tottenham Hotspur, Chelsea', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-avl', 'England', 'Premier League', 1, 'Aston Villa', 'AVL', 81, 55000000, 'Villa Park', '#670E36', '#F8FAFC', '#18181B', 'Top half', 'Predicted to finish 6th', 'Birmingham', 'Continental', 1874, 'The Villans', 'med', 'med', 'Professional', 'Loves the club', 'Rich', '42,657 all-seater', 'med', 'med', 'FA Cup | Carabao Cup', 'Birmingham City, Wolves', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-bou', 'England', 'Premier League', 1, 'Bournemouth', 'BOU', 77, 35000000, 'Vitality Stadium', '#DA291C', '#F8FAFC', '#F472B6', 'Mid-table', 'Predicted to finish 11th', 'Bournemouth', 'National', 1899, 'The Cherries', 'med', 'med', 'Professional', 'Loves the club', 'Rich', '11,307 all-seater', 'med', 'med', 'FA Cup | Carabao Cup', 'Southampton', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-bre', 'England', 'Premier League', 1, 'Brentford', 'BRE', 78, 38000000, 'Gtech Community Stadium', '#E30613', '#F472B6', '#1D4ED8', 'Mid-table', 'Predicted to finish 12th', 'London', 'National', 1889, 'The Bees', 'med', 'med', 'Professional', 'Loves the club', 'Secure', '17,250 all-seater', 'med', 'med', 'FA Cup | Carabao Cup', 'Fulham, QPR', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-bha', 'England', 'Premier League', 1, 'Brighton & Hove Albion', 'BHA', 80, 48000000, 'Amex Stadium', '#0057B8', '#FACC15', '#0F766E', 'Mid-table', 'Predicted to finish 9th', 'Brighton', 'National', 1901, 'The Seagulls', 'med', 'med', 'Professional', 'Loves the club', 'Rich', '31,876 all-seater', 'med', 'med', 'FA Cup | Carabao Cup', 'Crystal Palace', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-che', 'England', 'Premier League', 1, 'Chelsea', 'CHE', 83, 90000000, 'Stamford Bridge', '#034694', '#E5E7EB', '#111827', 'UEL Qualification', 'Predicted to finish 4th', 'London', 'Continental', 1905, 'The Blues', 'high', 'high', 'Professional', 'Ambitious', 'Rich', '40,341 all-seater', 'high', 'high', 'FA Cup | Carabao Cup', 'Arsenal, Tottenham Hotspur', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-cov', 'England', 'Premier League', 1, 'Coventry City', 'COV', 74, 20000000, 'Coventry Building Society Arena', '#38BDF8', '#0F172A', '#F8FAFC', 'Relegation Battlers', 'Predicted to finish 18th', 'Coventry', 'National', 1883, 'The Sky Blues', 'low', 'low', 'Professional', 'Enjoying life at the club', 'Okay', '32,609 all-seater', 'low', 'low', 'FA Cup | Carabao Cup', 'Aston Villa, Leicester', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-cry', 'England', 'Premier League', 1, 'Crystal Palace', 'CRY', 78, 40000000, 'Selhurst Park', '#1B458F', '#FACC15', '#F8FAFC', 'Mid-table', 'Predicted to finish 13th', 'London', 'National', 1905, 'The Eagles', 'med', 'med', 'Professional', 'Loves the club', 'Secure', '25,486 all-seater', 'med', 'med', 'FA Cup | Carabao Cup', 'Brighton & Hove Albion', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-eve', 'England', 'Premier League', 1, 'Everton', 'EVE', 77, 32000000, 'Goodison Park', '#003399', '#18181B', '#374151', 'Mid-table', 'Predicted to finish 14th', 'Liverpool', 'National', 1878, 'The Toffees', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '39,414 all-seater', 'med', 'med', 'FA Cup | Carabao Cup', 'Liverpool', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-ful', 'England', 'Premier League', 1, 'Fulham', 'FUL', 78, 42000000, 'Craven Cottage', '#F8FAFC', '#DC2626', '#18181B', 'Mid-table', 'Predicted to finish 10th', 'London', 'National', 1879, 'The Cottagers', 'med', 'med', 'Professional', 'Loves the club', 'Secure', '25,700 all-seater', 'med', 'med', 'FA Cup | Carabao Cup', 'Chelsea, Brentford', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-hul', 'England', 'Premier League', 1, 'Hull City', 'HUL', 73, 18000000, 'MKM Stadium', '#F59E0B', '#F8FAFC', '#18181B', 'Relegation Battlers', 'Predicted to finish 20th', 'Kingston upon Hull', 'National', 1904, 'The Tigers', 'low', 'low', 'Professional', 'Ambitious', 'Okay', '25,586 all-seater', 'low', 'low', 'FA Cup | Carabao Cup', 'Leeds United', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-ips', 'England', 'Premier League', 1, 'Ipswich Town', 'IPS', 74, 25000000, 'Portman Road', '#0044A9', '#7F1D1D', '#18181B', 'Relegation Battlers', 'Predicted to finish 17th', 'Ipswich', 'National', 1878, 'The Tractor Boys', 'low', 'low', 'Professional', 'Loves the club', 'Secure', '29,673 all-seater', 'low', 'low', 'FA Cup | Carabao Cup', 'Norwich City', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-lee', 'England', 'Premier League', 1, 'Leeds United', 'LEE', 77, 35000000, 'Elland Road', '#F8FAFC', '#FACC15', '#064E3B', 'Relegation Battlers', 'Predicted to finish 16th', 'Leeds', 'National', 1919, 'The Peacocks', 'low', 'low', 'Professional', 'Ambitious', 'Secure', '37,608 all-seater', 'low', 'low', 'FA Cup | Carabao Cup', 'Manchester United, Chelsea', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-liv', 'England', 'Premier League', 1, 'Liverpool', 'LIV', 86, 95000000, 'Anfield', '#C8102E', '#1E293B', '#F8FAFC', 'Title Challengers', 'Predicted to finish 3rd', 'Liverpool', 'Worldwide', 1892, 'The Reds', 'high', 'high', 'Professional', 'Loves the club', 'Rich', '61,276 all-seater', 'high', 'high', 'FA Cup | Carabao Cup', 'Manchester United, Everton', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-mci', 'England', 'Premier League', 1, 'Manchester City', 'MCI', 87, 130000000, 'Etihad Stadium', '#6CABDD', '#1E3A8A', '#7F1D1D', 'Title Challengers', 'Predicted to finish 1st', 'Manchester', 'Worldwide', 1880, 'The Citizens', 'high', 'high', 'Professional', 'Loves the club', 'Rich', '53,400 all-seater', 'high', 'high', 'FA Cup | Carabao Cup', 'Manchester United, Liverpool', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-mun', 'England', 'Premier League', 1, 'Manchester United', 'MUN', 83, 85000000, 'Old Trafford', '#DA291C', '#1E3A8A', '#F8FAFC', 'UEL Qualification', 'Predicted to finish 5th', 'Manchester', 'Worldwide', 1878, 'The Red Devils', 'high', 'high', 'Professional', 'Ambitious', 'Rich', '74,310 all-seater', 'high', 'high', 'FA Cup | Carabao Cup', 'Liverpool, Manchester City', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-new', 'England', 'Premier League', 1, 'Newcastle United', 'NEW', 82, 75000000, 'St James'' Park', '#18181B', '#7F1D1D', '#15803D', 'UEL Qualification', 'Predicted to finish 7th', 'Newcastle upon Tyne', 'Continental', 1892, 'The Magpies', 'med', 'med', 'Professional', 'Ambitious', 'Rich', '52,257 all-seater', 'med', 'med', 'FA Cup | Carabao Cup', 'Sunderland', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-nfo', 'England', 'Premier League', 1, 'Nottingham Forest', 'NFO', 78, 40000000, 'City Ground', '#DD0000', '#F8FAFC', '#1E3A8A', 'Mid-table', 'Predicted to finish 15th', 'Nottingham', 'National', 1865, 'The Tricky Trees', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '30,404 all-seater', 'med', 'med', 'FA Cup | Carabao Cup', 'Derby County', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-sun', 'England', 'Premier League', 1, 'Sunderland', 'SUN', 74, 22000000, 'Stadium of Light', '#DC2626', '#0F172A', '#FACC15', 'Relegation Battlers', 'Predicted to finish 19th', 'Sunderland', 'National', 1879, 'The Black Cats', 'low', 'low', 'Professional', 'Loves the club', 'Secure', '49,000 all-seater', 'low', 'low', 'FA Cup | Carabao Cup', 'Newcastle United', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-tot', 'England', 'Premier League', 1, 'Tottenham Hotspur', 'TOT', 82, 75000000, 'Tottenham Hotspur Stadium', '#F8FAFC', '#38BDF8', '#D6D3D1', 'Top half', 'Predicted to finish 8th', 'London', 'Continental', 1882, 'Spurs', 'high', 'high', 'Professional', 'Ambitious', 'Rich', '62,850 all-seater', 'high', 'high', 'FA Cup | Carabao Cup', 'Arsenal, Chelsea', 'The club has been allocated a maximum of 4 ESC slots for this season.');

-- ============================================================
-- Seed Data: Arsenal Players (eng-epl-ars)
-- Source: databases/players/players.sql
-- ============================================================

INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, position, age, ovr, pot, wage) VALUES
('ars-01', 'eng-epl-ars', 'David Raya', 'Spain', 'ESP', 'GK', 30, 86, 87, 130000),
('ars-02', 'eng-epl-ars', 'William Saliba', 'France', 'FRA', 'DF', 25, 88, 91, 210000),
('ars-03', 'eng-epl-ars', 'Cristhian Mosquera', 'Spain', 'ESP', 'DF', 22, 80, 87, 75000),
('ars-04', 'eng-epl-ars', 'Ben White', 'England', 'ENG', 'DF', 28, 84, 85, 160000),
('ars-05', 'eng-epl-ars', 'Piero Hincapié', 'Ecuador', 'ECU', 'DF', 24, 83, 87, 120000),
('ars-06', 'eng-epl-ars', 'Gabriel Magalhães', 'Brazil', 'BRA', 'DF', 28, 87, 88, 180000),
('ars-07', 'eng-epl-ars', 'Bukayo Saka', 'England', 'ENG', 'MF', 25, 89, 92, 260000),
('ars-08', 'eng-epl-ars', 'Martin Ødegaard', 'Norway', 'NOR', 'MF', 27, 89, 90, 250000),
('ars-10', 'eng-epl-ars', 'Eberechi Eze', 'England', 'ENG', 'MF', 28, 84, 85, 150000),
('ars-12', 'eng-epl-ars', 'Jurriën Timber', 'Netherlands', 'NED', 'DF', 25, 84, 88, 145000),
('ars-13', 'eng-epl-ars', 'Kepa Arrizabalaga', 'Spain', 'ESP', 'GK', 31, 81, 81, 110000),
('ars-14', 'eng-epl-ars', 'Viktor Gyökeres', 'Sweden', 'SWE', 'FW', 28, 87, 88, 220000),
('ars-15', 'eng-epl-ars', 'Ezri Konsa', 'England', 'ENG', 'DF', 28, 83, 84, 130000),
('ars-17', 'eng-epl-ars', 'Christos Tzolis', 'Greece', 'GRE', 'FW', 24, 79, 85, 70000),
('ars-20', 'eng-epl-ars', 'Noni Madueke', 'England', 'ENG', 'FW', 24, 81, 86, 105000),
('ars-23', 'eng-epl-ars', 'Mikel Merino', 'Spain', 'ESP', 'MF', 30, 84, 84, 140000),
('ars-29', 'eng-epl-ars', 'Kai Havertz', 'Germany', 'GER', 'FW', 27, 85, 86, 230000),
('ars-30', 'eng-epl-ars', 'Illan Meslier', 'France', 'FRA', 'GK', 26, 79, 83, 80000),
('ars-33', 'eng-epl-ars', 'Riccardo Calafiori', 'Italy', 'ITA', 'DF', 24, 83, 88, 135000),
('ars-36', 'eng-epl-ars', 'Martín Zubimendi', 'Spain', 'ESP', 'MF', 27, 85, 87, 170000),
('ars-39', 'eng-epl-ars', 'Bruno Guimarães', 'Brazil', 'BRA', 'MF', 28, 87, 88, 210000),
('ars-41', 'eng-epl-ars', 'Declan Rice', 'England', 'ENG', 'MF', 27, 88, 90, 250000),
('ars-49', 'eng-epl-ars', 'Myles Lewis-Skelly', 'England', 'ENG', 'DF', 20, 79, 88, 65000);

-- ============================================================
-- Seed Data: Aston Villa (eng-epl-avl)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, position, age, ovr, pot, wage) VALUES
('avl-01', 'eng-epl-avl', 'Zion Suzuki', 'Japan', 'JPN', 'GK', 24, 79, 85, 65000),
('avl-02', 'eng-epl-avl', 'Matty Cash', 'Poland', 'POL', 'DF', 29, 80, 81, 95000),
('avl-03', 'eng-epl-avl', 'Victor Lindelöf', 'Sweden', 'SWE', 'DF', 32, 79, 79, 100000),
('avl-04', 'eng-epl-avl', 'Taylor Harwood-Bellis', 'England', 'ENG', 'DF', 24, 78, 83, 60000),
('avl-05', 'eng-epl-avl', 'Tyrone Mings', 'England', 'ENG', 'DF', 33, 79, 79, 90000),
('avl-06', 'eng-epl-avl', 'Ross Barkley', 'England', 'ENG', 'MF', 32, 78, 78, 85000),
('avl-07', 'eng-epl-avl', 'John McGinn', 'Scotland', 'SCO', 'MF', 31, 82, 82, 120000),
('avl-08', 'eng-epl-avl', 'Boubacar Kamara', 'France', 'FRA', 'MF', 26, 83, 86, 130000),
('avl-10', 'eng-epl-avl', 'Emiliano Buendía', 'Argentina', 'ARG', 'MF', 29, 80, 81, 95000),
('avl-11', 'eng-epl-avl', 'Nicolas Jackson', 'Senegal', 'SEN', 'FW', 25, 82, 86, 125000),
('avl-13', 'eng-epl-avl', 'Matteo Ruggeri', 'Italy', 'ITA', 'DF', 24, 79, 84, 70000),
('avl-14', 'eng-epl-avl', 'Pau Torres', 'Spain', 'ESP', 'DF', 29, 83, 84, 135000),
('avl-17', 'eng-epl-avl', 'Alejandro Garnacho', 'Argentina', 'ARG', 'FW', 22, 83, 89, 130000),
('avl-18', 'eng-epl-avl', 'Tammy Abraham', 'England', 'ENG', 'FW', 28, 80, 81, 110000),
('avl-19', 'eng-epl-avl', 'Ibrahim Mbaye', 'Senegal', 'SEN', 'FW', 18, 74, 85, 30000),
('avl-20', 'eng-epl-avl', 'J. Jimoh-Aloba', 'England', 'ENG', 'MF', 20, 72, 82, 25000),
('avl-22', 'eng-epl-avl', 'Ian Maatsen', 'Netherlands', 'NED', 'DF', 24, 81, 86, 95000),
('avl-24', 'eng-epl-avl', 'Amadou Onana', 'Belgium', 'BEL', 'MF', 25, 83, 87, 135000),
('avl-26', 'eng-epl-avl', 'Lamare Bogarde', 'Netherlands', 'NED', 'MF', 22, 74, 81, 35000),
('avl-27', 'eng-epl-avl', 'Leon Goretzka', 'Germany', 'GER', 'MF', 31, 83, 83, 160000),
('avl-29', 'eng-epl-avl', 'Aaron Wan-Bissaka', 'DR Congo', 'COD', 'DF', 28, 80, 81, 95000),
('avl-35', 'eng-epl-avl', 'João Gomes', 'Brazil', 'BRA', 'MF', 25, 82, 86, 115000),
('avl-39', 'eng-epl-avl', 'Brian Madjo', 'England', 'ENG', 'FW', 19, 71, 82, 20000),
('avl-40', 'eng-epl-avl', 'Marco Bizot', 'Netherlands', 'NED', 'GK', 35, 77, 77, 50000),
('avl-42', 'eng-epl-avl', 'James Wright', 'England', 'ENG', 'GK', 21, 70, 79, 18000),
('avl-44', 'eng-epl-avl', 'Johan Manzambi', 'Switzerland', 'SUI', 'MF', 20, 73, 83, 28000),
('avl-47', 'eng-epl-avl', 'Alysson', 'Brazil', 'BRA', 'FW', 20, 74, 84, 32000),
('avl-48', 'eng-epl-avl', 'Modou Kéba Cissé', 'Senegal', 'SEN', 'DF', 20, 72, 82, 22000),
('avl-53', 'eng-epl-avl', 'George Hemmings', 'England', 'ENG', 'MF', 19, 70, 80, 18000);

-- ============================================================
-- Seed Data: Bournemouth (eng-epl-bou)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, position, age, ovr, pot, wage) VALUES
('bou-01', 'eng-epl-bou', 'Đorđe Petrović', 'Serbia', 'SRB', 'GK', 26, 80, 84, 75000),
('bou-02', 'eng-epl-bou', 'Julián Araujo', 'Mexico', 'MEX', 'DF', 25, 76, 81, 50000),
('bou-03', 'eng-epl-bou', 'Adrien Truffert', 'France', 'FRA', 'DF', 24, 79, 83, 70000),
('bou-04', 'eng-epl-bou', 'Lewis Cook', 'England', 'ENG', 'MF', 29, 78, 79, 75000),
('bou-05', 'eng-epl-bou', 'James Hill', 'England', 'ENG', 'DF', 24, 74, 79, 40000),
('bou-06', 'eng-epl-bou', 'Julio Soler', 'Argentina', 'ARG', 'DF', 21, 74, 83, 35000),
('bou-07', 'eng-epl-bou', 'David Brooks', 'Wales', 'WAL', 'MF', 29, 76, 77, 60000),
('bou-08', 'eng-epl-bou', 'Alex Scott', 'England', 'ENG', 'MF', 23, 78, 84, 65000),
('bou-09', 'eng-epl-bou', 'Evanilson', 'Brazil', 'BRA', 'FW', 26, 81, 84, 95000),
('bou-10', 'eng-epl-bou', 'Ryan Christie', 'Scotland', 'SCO', 'MF', 31, 78, 78, 70000),
('bou-11', 'eng-epl-bou', 'Ben Gannon-Doak', 'Scotland', 'SCO', 'FW', 20, 75, 84, 42000),
('bou-12', 'eng-epl-bou', 'Tyler Adams', 'United States', 'USA', 'MF', 27, 79, 81, 80000),
('bou-14', 'eng-epl-bou', 'António Silva', 'Portugal', 'POR', 'DF', 22, 82, 88, 105000),
('bou-15', 'eng-epl-bou', 'Adam Smith', 'England', 'ENG', 'DF', 35, 74, 74, 45000),
('bou-16', 'eng-epl-bou', 'Marcus Tavernier', 'England', 'ENG', 'MF', 27, 78, 80, 72000),
('bou-17', 'eng-epl-bou', 'Fraser Forster', 'England', 'ENG', 'GK', 38, 73, 73, 35000),
('bou-18', 'eng-epl-bou', 'Bafodé Diakité', 'France', 'FRA', 'DF', 25, 80, 84, 80000),
('bou-19', 'eng-epl-bou', 'Justin Kluivert', 'Netherlands', 'NED', 'FW', 27, 80, 82, 85000),
('bou-20', 'eng-epl-bou', 'Michele Di Gregorio', 'Italy', 'ITA', 'GK', 29, 82, 83, 95000),
('bou-21', 'eng-epl-bou', 'Amine Adli', 'Morocco', 'MAR', 'MF', 26, 79, 82, 75000),
('bou-22', 'eng-epl-bou', 'Eli Junior Kroupi', 'France', 'FRA', 'FW', 20, 76, 86, 45000),
('bou-24', 'eng-epl-bou', 'Juanlu Sánchez', 'Spain', 'ESP', 'DF', 23, 78, 84, 60000),
('bou-27', 'eng-epl-bou', 'Alex Tóth', 'Hungary', 'HUN', 'MF', 20, 73, 82, 30000),
('bou-28', 'eng-epl-bou', 'Max Aarons', 'England', 'ENG', 'DF', 26, 76, 79, 55000),
('bou-29', 'eng-epl-bou', 'Daniel Jebbison', 'Canada', 'CAN', 'FW', 23, 73, 80, 32000),
('bou-30', 'eng-epl-bou', 'Álvaro Rodríguez', 'Uruguay', 'URU', 'FW', 22, 74, 82, 38000),
('bou-37', 'eng-epl-bou', 'Rayan', 'Brazil', 'BRA', 'FW', 20, 75, 85, 40000),
('bou-44', 'eng-epl-bou', 'Veljko Milosavljević', 'Serbia', 'SRB', 'DF', 19, 72, 82, 24000);

-- ============================================================
-- Seed Data: Brentford (eng-epl-bre)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, position, age, ovr, pot, wage) VALUES
('bre-01', 'eng-epl-bre', 'Caoimhín Kelleher', 'Republic of Ireland', 'IRL', 'GK', 27, 81, 84, 85000),
('bre-02', 'eng-epl-bre', 'Aaron Hickey', 'Scotland', 'SCO', 'DF', 23, 78, 81, 65000),
('bre-03', 'eng-epl-bre', 'Rico Henry', 'Jamaica', 'JAM', 'DF', 29, 78, 79, 70000),
('bre-04', 'eng-epl-bre', 'Sepp van den Berg', 'Netherlands', 'NED', 'DF', 31, 81, 82, 89000),
('bre-06', 'eng-epl-bre', 'Yehor Yarmolyuk', 'Ukraine', 'UKR', 'MF', 22, 76, 84, 48000),
('bre-07', 'eng-epl-bre', 'Kevin Schade', 'Germany', 'GER', 'FW', 24, 78, 83, 70000),
('bre-08', 'eng-epl-bre', 'Mathias Jensen', 'Denmark', 'DEN', 'MF', 30, 78, 78, 75000),
('bre-09', 'eng-epl-bre', 'Igor Thiago', 'Brazil', 'BRA', 'FW', 25, 79, 83, 80000),
('bre-10', 'eng-epl-bre', 'Josh Dasilva', 'England', 'ENG', 'MF', 27, 75, 77, 55000),
('bre-11', 'eng-epl-bre', 'Dango Ouattara', 'Burkina Faso', 'BFA', 'FW', 24, 79, 83, 75000),
('bre-12', 'eng-epl-bre', 'Hákon Valdimarsson', 'Iceland', 'ISL', 'GK', 24, 74, 80, 35000),
('bre-13', 'eng-epl-bre', 'Callum Wilson', 'England', 'ENG', 'FW', 34, 77, 77, 80000),
('bre-14', 'eng-epl-bre', 'Fábio Carvalho', 'Portugal', 'POR', 'MF', 24, 77, 82, 65000),
('bre-17', 'eng-epl-bre', 'Antoni Milambo', 'Netherlands', 'NED', 'MF', 21, 76, 85, 45000),
('bre-18', 'eng-epl-bre', 'Mamadou Sangaré', 'Mali', 'MLI', 'MF', 24, 75, 81, 42000),
('bre-19', 'eng-epl-bre', 'Jaidon Anthony', 'England', 'ENG', 'FW', 26, 75, 77, 50000),
('bre-20', 'eng-epl-bre', 'Kristoffer Ajer', 'Norway', 'NOR', 'DF', 28, 78, 79, 72000),
('bre-22', 'eng-epl-bre', 'Nathan Collins', 'Republic of Ireland', 'IRL', 'DF', 25, 80, 84, 85000),
('bre-23', 'eng-epl-bre', 'Keane Lewis-Potter', 'England', 'ENG', 'MF', 25, 77, 80, 60000),
('bre-24', 'eng-epl-bre', 'Mikkel Damsgaard', 'Denmark', 'DEN', 'MF', 26, 80, 83, 85000),
('bre-25', 'eng-epl-bre', 'El Hadji Malick Diouf', 'Senegal', 'SEN', 'DF', 21, 77, 84, 50000),
('bre-27', 'eng-epl-bre', 'Vitaly Janelt', 'Germany', 'GER', 'MF', 28, 78, 79, 72000),
('bre-31', 'eng-epl-bre', 'Ellery Balcombe', 'England', 'ENG', 'GK', 26, 70, 74, 22000),
('bre-33', 'eng-epl-bre', 'Michael Kayode', 'Italy', 'ITA', 'DF', 22, 78, 85, 58000),
('bre-36', 'eng-epl-bre', 'Kim Ji-soo', 'South Korea', 'KOR', 'DF', 21, 73, 81, 30000),
('bre-39', 'eng-epl-bre', 'Gustavo Nunes', 'Brazil', 'BRA', 'FW', 20, 74, 83, 35000),
('bre-44', 'eng-epl-bre', 'Jannik Schuster', 'Austria', 'AUT', 'DF', 20, 71, 80, 22000),
('bre-47', 'eng-epl-bre', 'Kaye Furo', 'Belgium', 'BEL', 'FW', 19, 70, 80, 18000),
('bre-48', 'eng-epl-bre', 'Benjamin Fredrick', 'Nigeria', 'NGA', 'DF', 21, 71, 79, 20000);

-- ============================================================
-- Seed Data: Brighton & Hove Albion (eng-epl-bha)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, position, age, ovr, pot, wage) VALUES
('bha-01', 'eng-epl-bha', 'Bart Verbruggen', 'Netherlands', 'NED', 'GK', 24, 81, 86, 85000),
('bha-03', 'eng-epl-bha', 'Jaouen Hadjam', 'Algeria', 'ALG', 'DF', 23, 76, 81, 48000),
('bha-04', 'eng-epl-bha', 'Pascal Struijk', 'Netherlands', 'NED', 'DF', 27, 79, 81, 75000),
('bha-05', 'eng-epl-bha', 'Lewis Dunk', 'England', 'ENG', 'DF', 34, 79, 79, 95000),
('bha-07', 'eng-epl-bha', 'Kaoru Mitoma', 'Japan', 'JPN', 'MF', 29, 82, 83, 120000),
('bha-08', 'eng-epl-bha', 'Jack Hinshelwood', 'England', 'ENG', 'MF', 21, 77, 85, 55000),
('bha-09', 'eng-epl-bha', 'Stefanos Tzimas', 'Greece', 'GRE', 'FW', 20, 76, 85, 45000),
('bha-10', 'eng-epl-bha', 'Georginio Rutter', 'France', 'FRA', 'FW', 24, 80, 84, 90000),
('bha-11', 'eng-epl-bha', 'Yankuba Minteh', 'Gambia', 'GAM', 'MF', 22, 79, 86, 70000),
('bha-12', 'eng-epl-bha', 'Promise David', 'Canada', 'CAN', 'FW', 25, 76, 80, 48000),
('bha-13', 'eng-epl-bha', 'Pascal Groß', 'Germany', 'GER', 'MF', 35, 79, 79, 85000),
('bha-14', 'eng-epl-bha', 'Chema Andrés', 'Spain', 'ESP', 'MF', 21, 74, 83, 35000),
('bha-15', 'eng-epl-bha', 'Ibrahim Osman', 'Ghana', 'GHA', 'MF', 21, 75, 83, 42000),
('bha-19', 'eng-epl-bha', 'Charalampos Kostoulas', 'Greece', 'GRE', 'FW', 19, 74, 85, 32000),
('bha-20', 'eng-epl-bha', 'Costinha', 'Portugal', 'POR', 'DF', 26, 77, 80, 58000),
('bha-21', 'eng-epl-bha', 'Olivier Boscagli', 'France', 'FRA', 'DF', 28, 79, 80, 75000),
('bha-23', 'eng-epl-bha', 'Jason Steele', 'England', 'ENG', 'GK', 36, 74, 74, 40000),
('bha-24', 'eng-epl-bha', 'Ferdi Kadıoğlu', 'Turkey', 'TUR', 'DF', 26, 80, 83, 85000),
('bha-25', 'eng-epl-bha', 'Diego Gómez', 'Paraguay', 'PAR', 'MF', 23, 78, 84, 65000),
('bha-26', 'eng-epl-bha', 'Yasin Ayari', 'Sweden', 'SWE', 'MF', 22, 76, 82, 50000),
('bha-27', 'eng-epl-bha', 'Mats Wieffer', 'Netherlands', 'NED', 'DF', 26, 80, 83, 85000),
('bha-28', 'eng-epl-bha', 'Evan Ferguson', 'Republic of Ireland', 'IRL', 'FW', 21, 78, 85, 70000),
('bha-29', 'eng-epl-bha', 'Maxim De Cuyper', 'Belgium', 'BEL', 'DF', 25, 80, 84, 80000),
('bha-30', 'eng-epl-bha', 'Michael Svoboda', 'Austria', 'AUT', 'DF', 27, 75, 77, 45000),
('bha-33', 'eng-epl-bha', 'Matt O''Riley', 'Denmark', 'DEN', 'MF', 25, 80, 83, 85000),
('bha-35', 'eng-epl-bha', 'Malick Yalcouyé', 'Ivory Coast', 'CIV', 'MF', 20, 74, 84, 32000),
('bha-36', 'eng-epl-bha', 'Zadok Yohanna', 'Nigeria', 'NGA', 'MF', 20, 71, 80, 22000),
('bha-38', 'eng-epl-bha', 'Tom McGill', 'Canada', 'CAN', 'GK', 26, 70, 74, 20000),
('bha-39', 'eng-epl-bha', 'Femi Azeez', 'Nigeria', 'NGA', 'MF', 25, 74, 77, 38000),
('bha-44', 'eng-epl-bha', 'Luka Vušković', 'Croatia', 'CRO', 'DF', 19, 76, 87, 45000);

-- ============================================================
-- Seed Data: Chelsea (eng-epl-che)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, position, age, ovr, pot, wage) VALUES
('che-01', 'eng-epl-che', 'Emiliano Martínez', 'Argentina', 'ARG', 'GK', 34, 86, 86, 170000),
('che-02', 'eng-epl-che', 'Marco Palestra', 'Italy', 'ITA', 'DF', 21, 76, 84, 50000),
('che-03', 'eng-epl-che', 'Wesley Fofana', 'France', 'FRA', 'DF', 25, 82, 86, 150000),
('che-04', 'eng-epl-che', 'Valentín Barco', 'Argentina', 'ARG', 'MF', 22, 78, 85, 70000),
('che-05', 'eng-epl-che', 'Maxence Lacroix', 'France', 'FRA', 'DF', 26, 81, 84, 115000),
('che-06', 'eng-epl-che', 'Levi Colwill', 'England', 'ENG', 'DF', 23, 83, 88, 140000),
('che-07', 'eng-epl-che', 'Pedro Neto', 'Portugal', 'POR', 'FW', 26, 83, 86, 150000),
('che-09', 'eng-epl-che', 'João Pedro', 'Brazil', 'BRA', 'FW', 24, 82, 86, 130000),
('che-10', 'eng-epl-che', 'Cole Palmer', 'England', 'ENG', 'MF', 24, 88, 92, 230000),
('che-11', 'eng-epl-che', 'Jamie Gittens', 'England', 'ENG', 'FW', 22, 81, 88, 110000),
('che-14', 'eng-epl-che', 'Jordan Henderson', 'England', 'ENG', 'MF', 36, 77, 77, 90000),
('che-17', 'eng-epl-che', 'Morgan Rogers', 'England', 'ENG', 'MF', 24, 82, 87, 120000),
('che-18', 'eng-epl-che', 'Danny Welbeck', 'England', 'ENG', 'FW', 35, 77, 77, 75000),
('che-21', 'eng-epl-che', 'Jorrel Hato', 'Netherlands', 'NED', 'DF', 20, 80, 88, 90000),
('che-22', 'eng-epl-che', 'Emmanuel Emegha', 'Netherlands', 'NED', 'FW', 23, 78, 84, 70000),
('che-23', 'eng-epl-che', 'Geovany Quenda', 'Portugal', 'POR', 'FW', 19, 78, 88, 65000),
('che-24', 'eng-epl-che', 'Reece James', 'England', 'ENG', 'DF', 26, 84, 86, 200000),
('che-25', 'eng-epl-che', 'Moisés Caicedo', 'Ecuador', 'ECU', 'MF', 24, 86, 89, 190000),
('che-27', 'eng-epl-che', 'Malo Gusto', 'France', 'FRA', 'DF', 23, 82, 86, 120000),
('che-28', 'eng-epl-che', 'Teddy Sharman-Lowe', 'England', 'ENG', 'GK', 23, 71, 78, 25000),
('che-29', 'eng-epl-che', 'Pep Chavarría', 'Spain', 'ESP', 'DF', 28, 76, 77, 55000),
('che-30', 'eng-epl-che', 'Aarón Anselmino', 'Argentina', 'ARG', 'DF', 21, 76, 85, 48000),
('che-31', 'eng-epl-che', 'Reggie Watson', 'England', 'ENG', 'MF', 19, 70, 81, 20000),
('che-32', 'eng-epl-che', 'Mahdi Nicoll-Jazuli', 'England', 'ENG', 'MF', 19, 69, 80, 18000),
('che-34', 'eng-epl-che', 'Josh Acheampong', 'England', 'ENG', 'DF', 20, 75, 84, 42000),
('che-37', 'eng-epl-che', 'Olutayo Subuloye', 'England', 'ENG', 'DF', 19, 70, 80, 20000),
('che-39', 'eng-epl-che', 'Mike Penders', 'Belgium', 'BEL', 'GK', 21, 75, 85, 40000),
('che-41', 'eng-epl-che', 'Estêvão', 'Brazil', 'BRA', 'FW', 19, 80, 90, 95000),
('che-44', 'eng-epl-che', 'Gabriel Slonina', 'United States', 'USA', 'GK', 22, 74, 82, 35000),
('che-45', 'eng-epl-che', 'Roméo Lavia', 'Belgium', 'BEL', 'MF', 22, 80, 87, 110000);

-- ============================================================
-- Seed Data: Coventry City (eng-epl-cov)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, position, age, ovr, pot, wage) VALUES
('cov-02', 'eng-epl-cov', 'Ethan Pinnock', 'Jamaica', 'JAM', 'DF', 33, 76, 76, 55000),
('cov-03', 'eng-epl-cov', 'Jay Dasilva', 'Wales', 'WAL', 'DF', 28, 73, 74, 35000),
('cov-04', 'eng-epl-cov', 'Bobby Thomas', 'England', 'ENG', 'DF', 25, 75, 79, 42000),
('cov-05', 'eng-epl-cov', 'Jack Rudoni', 'England', 'ENG', 'MF', 25, 76, 80, 48000),
('cov-06', 'eng-epl-cov', 'Matt Grimes', 'England', 'ENG', 'MF', 31, 75, 75, 45000),
('cov-07', 'eng-epl-cov', 'Tatsuhiro Sakamoto', 'Japan', 'JPN', 'FW', 29, 75, 75, 42000),
('cov-08', 'eng-epl-cov', 'Caleb Yirenkyi', 'Ghana', 'GHA', 'MF', 20, 72, 81, 22000),
('cov-09', 'eng-epl-cov', 'Ellis Simms', 'England', 'ENG', 'FW', 25, 75, 78, 45000),
('cov-10', 'eng-epl-cov', 'Ephron Mason-Clark', 'Jamaica', 'JAM', 'FW', 27, 74, 76, 38000),
('cov-11', 'eng-epl-cov', 'Haji Wright', 'United States', 'USA', 'FW', 28, 77, 78, 60000),
('cov-13', 'eng-epl-cov', 'Ben Wilson', 'England', 'ENG', 'GK', 34, 72, 72, 28000),
('cov-14', 'eng-epl-cov', 'Taiwo Awoniyi', 'Nigeria', 'NGA', 'FW', 29, 77, 78, 65000),
('cov-16', 'eng-epl-cov', 'Frank Onyeka', 'Nigeria', 'NGA', 'MF', 28, 76, 77, 55000),
('cov-18', 'eng-epl-cov', 'Loum Tchaouna', 'France', 'FRA', 'FW', 23, 75, 81, 42000),
('cov-19', 'eng-epl-cov', 'Carl Rushworth', 'England', 'ENG', 'GK', 25, 75, 80, 40000),
('cov-20', 'eng-epl-cov', 'Kaine Kesler-Hayden', 'England', 'ENG', 'DF', 23, 74, 79, 35000),
('cov-21', 'eng-epl-cov', 'Jake Bidwell', 'England', 'ENG', 'DF', 33, 72, 72, 28000),
('cov-22', 'eng-epl-cov', 'Joel Latibeaudiere', 'Jamaica', 'JAM', 'DF', 26, 74, 76, 38000),
('cov-23', 'eng-epl-cov', 'B. Thomas-Asante', 'Ghana', 'GHA', 'FW', 27, 74, 75, 38000),
('cov-24', 'eng-epl-cov', 'Aurèle Amenda', 'Switzerland', 'SUI', 'DF', 23, 75, 81, 42000),
('cov-25', 'eng-epl-cov', 'Dan Bentley', 'England', 'ENG', 'GK', 33, 73, 73, 30000),
('cov-26', 'eng-epl-cov', 'Luke Woolfenden', 'England', 'ENG', 'DF', 27, 74, 76, 38000),
('cov-27', 'eng-epl-cov', 'Milan van Ewijk', 'Netherlands', 'NED', 'DF', 26, 76, 79, 48000),
('cov-28', 'eng-epl-cov', 'Josh Eccles', 'England', 'ENG', 'MF', 26, 74, 77, 36000),
('cov-29', 'eng-epl-cov', 'Victor Torp', 'Denmark', 'DEN', 'MF', 27, 75, 77, 42000),
('cov-30', 'eng-epl-cov', 'Stephen Mfuni', 'England', 'ENG', 'DF', 18, 69, 80, 16000),
('cov-38', 'eng-epl-cov', 'Gustavo Hamer', 'Netherlands', 'NED', 'MF', 29, 78, 78, 68000),
('cov-49', 'eng-epl-cov', 'Sidiki Cherif', 'Guinea', 'GUI', 'FW', 19, 71, 80, 20000),
('cov-99', 'eng-epl-cov', 'Yann Gboho', 'France', 'FRA', 'FW', 25, 75, 79, 45000);

-- ============================================================
-- Seed Data: Crystal Palace (eng-epl-cry)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, position, age, ovr, pot, wage) VALUES
('cry-01', 'eng-epl-cry', 'Dean Henderson', 'International', 'INT', 'GK', 22, 82, 85, 97000),
('cry-03', 'eng-epl-cry', 'Tyrick Mitchell', 'International', 'INT', 'DF', 31, 80, 81, 81000),
('cry-04', 'eng-epl-cry', 'Chadi Riad', 'International', 'INT', 'DF', 19, 76, 79, 49000),
('cry-05', 'eng-epl-cry', 'Axel Disasi', 'International', 'INT', 'DF', 31, 77, 78, 57000),
('cry-06', 'eng-epl-cry', 'Jaydee Canvot', 'International', 'INT', 'DF', 32, 78, 79, 65000),
('cry-07', 'eng-epl-cry', 'Ismaïla Sarr', 'International', 'INT', 'FW', 21, 76, 79, 49000),
('cry-08', 'eng-epl-cry', 'Jefferson Lerma', 'International', 'INT', 'MF', 19, 81, 84, 89000),
('cry-09', 'eng-epl-cry', 'Eddie Nketiah', 'International', 'INT', 'FW', 30, 81, 82, 89000),
('cry-10', 'eng-epl-cry', 'Yéremy Pino', 'International', 'INT', 'FW', 32, 81, 82, 89000),
('cry-11', 'eng-epl-cry', 'Dwight McNeil', 'International', 'INT', 'FW', 21, 76, 79, 49000),
('cry-12', 'eng-epl-cry', 'Zavier Gozo', 'International', 'INT', 'FW', 23, 78, 81, 65000),
('cry-14', 'eng-epl-cry', 'Jean-Philippe Mateta', 'International', 'INT', 'FW', 26, 76, 77, 49000),
('cry-17', 'eng-epl-cry', 'Takehiro Tomiyasu', 'International', 'INT', 'DF', 30, 77, 78, 57000),
('cry-18', 'eng-epl-cry', 'Daichi Kamada', 'International', 'INT', 'MF', 19, 74, 77, 33000),
('cry-19', 'eng-epl-cry', 'Will Hughes', 'International', 'INT', 'MF', 20, 78, 81, 65000),
('cry-20', 'eng-epl-cry', 'Adam Wharton', 'International', 'INT', 'MF', 24, 78, 79, 65000),
('cry-21', 'eng-epl-cry', 'Honest Ahanor', 'International', 'INT', 'DF', 24, 78, 79, 65000),
('cry-22', 'eng-epl-cry', 'Jørgen Strand Larsen', 'International', 'INT', 'FW', 19, 76, 79, 49000),
('cry-23', 'eng-epl-cry', 'Quinten Timber', 'International', 'INT', 'MF', 24, 79, 80, 73000),
('cry-24', 'eng-epl-cry', 'Darío Osorio', 'International', 'INT', 'FW', 33, 74, 75, 33000),
('cry-25', 'eng-epl-cry', 'Anan Khalaili', 'International', 'INT', 'DF', 26, 82, 83, 97000),
('cry-26', 'eng-epl-cry', 'Chris Richards', 'International', 'INT', 'DF', 26, 77, 78, 57000),
('cry-28', 'eng-epl-cry', 'Cheick Doucouré', 'International', 'INT', 'MF', 28, 81, 82, 89000),
('cry-29', 'eng-epl-cry', 'Evann Guessand', 'International', 'INT', 'FW', 26, 76, 77, 49000),
('cry-30', 'eng-epl-cry', 'Óscar Mingueza', 'International', 'INT', 'DF', 31, 74, 75, 33000),
('cry-31', 'eng-epl-cry', 'Remi Matthews', 'International', 'INT', 'GK', 23, 82, 85, 97000),
('cry-33', 'eng-epl-cry', 'Ben Chilwell', 'International', 'INT', 'DF', 31, 79, 80, 73000),
('cry-44', 'eng-epl-cry', 'Walter Benítez', 'International', 'INT', 'GK', 21, 82, 85, 97000);

-- ============================================================
-- Seed Data: Everton (eng-epl-eve)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, position, age, ovr, pot, wage) VALUES
('eve-01', 'eng-epl-eve', 'Jordan Pickford', 'International', 'INT', 'GK', 30, 75, 76, 41000),
('eve-02', 'eng-epl-eve', 'Ainsley Maitland-Niles', 'International', 'INT', 'DF', 33, 80, 81, 81000),
('eve-04', 'eng-epl-eve', 'Jarrad Branthwaite', 'International', 'INT', 'DF', 33, 82, 83, 97000),
('eve-05', 'eng-epl-eve', 'Michael Keane', 'International', 'INT', 'DF', 29, 75, 76, 41000),
('eve-06', 'eng-epl-eve', 'James Tarkowski', 'International', 'INT', 'DF', 30, 79, 80, 73000),
('eve-08', 'eng-epl-eve', 'Kiernan Dewsbury-Hall', 'International', 'INT', 'MF', 33, 81, 82, 89000),
('eve-10', 'eng-epl-eve', 'Jack Grealish', 'International', 'INT', 'FW', 20, 82, 85, 97000),
('eve-11', 'eng-epl-eve', 'Thierno Barry', 'International', 'INT', 'FW', 21, 80, 83, 81000),
('eve-12', 'eng-epl-eve', 'Mark Travers', 'International', 'INT', 'GK', 28, 81, 82, 89000),
('eve-15', 'eng-epl-eve', 'Jake O''Brien', 'International', 'INT', 'DF', 21, 80, 83, 81000),
('eve-16', 'eng-epl-eve', 'Vitalii Mykolenko', 'International', 'INT', 'DF', 31, 76, 77, 49000),
('eve-19', 'eng-epl-eve', 'Tyrique George', 'International', 'INT', 'FW', 24, 78, 79, 65000),
('eve-20', 'eng-epl-eve', 'Tyler Dibling', 'International', 'INT', 'FW', 33, 82, 83, 97000),
('eve-22', 'eng-epl-eve', 'Brennan Johnson', 'International', 'INT', 'FW', 21, 79, 82, 73000),
('eve-23', 'eng-epl-eve', 'Christian Nørgaard', 'International', 'INT', 'MF', 30, 75, 76, 41000),
('eve-24', 'eng-epl-eve', 'Charly Alcaraz', 'International', 'INT', 'MF', 28, 76, 77, 49000),
('eve-30', 'eng-epl-eve', 'Hayden Hackney', 'International', 'INT', 'MF', 31, 74, 75, 33000),
('eve-31', 'eng-epl-eve', 'Tom King', 'International', 'INT', 'GK', 24, 82, 83, 97000),
('eve-34', 'eng-epl-eve', 'Merlin Röhl', 'International', 'INT', 'MF', 23, 77, 80, 57000),
('eve-37', 'eng-epl-eve', 'James Garner', 'International', 'INT', 'MF', 32, 74, 75, 33000),
('eve-45', 'eng-epl-eve', 'Harrison Armstrong', 'International', 'INT', 'MF', 23, 78, 81, 65000);

-- ============================================================
-- Seed Data: Fulham (eng-epl-ful)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, position, age, ovr, pot, wage) VALUES
('ful-01', 'eng-epl-ful', 'Bernd Leno', 'International', 'INT', 'GK', 21, 78, 81, 65000),
('ful-02', 'eng-epl-ful', 'Kenny Tete', 'International', 'INT', 'DF', 21, 76, 79, 49000),
('ful-03', 'eng-epl-ful', 'Calvin Bassey', 'International', 'INT', 'DF', 31, 75, 76, 41000),
('ful-04', 'eng-epl-ful', 'Jorge Cuenca', 'International', 'INT', 'DF', 26, 82, 83, 97000),
('ful-05', 'eng-epl-ful', 'Joachim Andersen', 'International', 'INT', 'DF', 22, 80, 83, 81000),
('ful-06', 'eng-epl-ful', 'Harrison Reed', 'International', 'INT', 'MF', 22, 79, 82, 73000),
('ful-07', 'eng-epl-ful', 'Gonzalo García', 'International', 'INT', 'FW', 32, 82, 83, 97000),
('ful-08', 'eng-epl-ful', 'César Palacios', 'International', 'INT', 'MF', 28, 76, 77, 49000),
('ful-09', 'eng-epl-ful', 'Rodrigo Muniz', 'International', 'INT', 'FW', 20, 78, 81, 65000),
('ful-10', 'eng-epl-ful', 'Tom Cairney', 'International', 'INT', 'MF', 24, 81, 82, 89000),
('ful-11', 'eng-epl-ful', 'Kevin', 'International', 'INT', 'FW', 25, 79, 80, 73000),
('ful-14', 'eng-epl-ful', 'Oscar Bobb', 'International', 'INT', 'FW', 22, 75, 78, 41000),
('ful-15', 'eng-epl-ful', 'Hugo Larsson', 'International', 'INT', 'MF', 28, 81, 82, 89000),
('ful-16', 'eng-epl-ful', 'Sander Berge', 'International', 'INT', 'MF', 30, 82, 83, 97000),
('ful-17', 'eng-epl-ful', 'Alex Iwobi', 'International', 'INT', 'MF', 26, 80, 81, 81000),
('ful-18', 'eng-epl-ful', 'Jonah Kusi-Asare', 'International', 'INT', 'FW', 24, 75, 76, 41000),
('ful-19', 'eng-epl-ful', 'Shea Charles', 'International', 'INT', 'MF', 25, 77, 78, 57000),
('ful-20', 'eng-epl-ful', 'Manuel Ángel', 'International', 'INT', 'MF', 27, 77, 78, 57000),
('ful-21', 'eng-epl-ful', 'Timothy Castagne', 'International', 'INT', 'DF', 27, 77, 78, 57000),
('ful-22', 'eng-epl-ful', 'David Affengruber', 'International', 'INT', 'DF', 24, 80, 81, 81000),
('ful-23', 'eng-epl-ful', 'Benjamin Lecomte', 'International', 'INT', 'GK', 21, 76, 79, 49000),
('ful-24', 'eng-epl-ful', 'Josh King', 'International', 'INT', 'MF', 29, 82, 83, 97000),
('ful-30', 'eng-epl-ful', 'Ryan Sessegnon', 'International', 'INT', 'MF', 24, 77, 78, 57000),
('ful-32', 'eng-epl-ful', 'Emile Smith Rowe', 'International', 'INT', 'MF', 26, 79, 80, 73000),
('ful-33', 'eng-epl-ful', 'Antonee Robinson', 'International', 'INT', 'DF', 31, 77, 78, 57000),
('ful-36', 'eng-epl-ful', 'Alex Borto', 'International', 'INT', 'GK', 23, 80, 83, 81000),
('ful-44', 'eng-epl-ful', 'Luc de Fougerolles', 'International', 'INT', 'DF', 25, 74, 75, 33000);

-- ============================================================
-- Seed Data: Hull City (eng-epl-hul)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, position, age, ovr, pot, wage) VALUES
('hul-01', 'eng-epl-hul', 'Jack Butland', 'International', 'INT', 'GK', 30, 76, 77, 49000),
('hul-02', 'eng-epl-hul', 'Lewie Coyle', 'International', 'INT', 'DF', 27, 76, 77, 49000),
('hul-03', 'eng-epl-hul', 'Ryan Giles', 'International', 'INT', 'DF', 33, 80, 81, 81000),
('hul-04', 'eng-epl-hul', 'Charlie Hughes', 'International', 'INT', 'DF', 22, 77, 80, 57000),
('hul-05', 'eng-epl-hul', 'Hidemasa Morita', 'International', 'INT', 'MF', 22, 76, 79, 49000),
('hul-06', 'eng-epl-hul', 'Semi Ajayi', 'International', 'INT', 'DF', 25, 74, 75, 33000),
('hul-07', 'eng-epl-hul', 'Sorba Thomas', 'International', 'INT', 'FW', 23, 80, 83, 81000),
('hul-08', 'eng-epl-hul', 'Eliot Matazo', 'International', 'INT', 'MF', 31, 77, 78, 57000),
('hul-09', 'eng-epl-hul', 'Oli McBurnie', 'International', 'INT', 'FW', 19, 79, 82, 73000),
('hul-10', 'eng-epl-hul', 'Mohamed Belloumi', 'International', 'INT', 'FW', 19, 74, 77, 33000),
('hul-11', 'eng-epl-hul', 'Joe Gelhardt', 'International', 'INT', 'MF', 25, 75, 76, 41000),
('hul-12', 'eng-epl-hul', 'Dillon Phillips', 'International', 'INT', 'GK', 29, 75, 76, 41000),
('hul-14', 'eng-epl-hul', 'Jens Hjertø-Dahl', 'International', 'INT', 'MF', 33, 79, 80, 73000),
('hul-15', 'eng-epl-hul', 'John Egan', 'International', 'INT', 'DF', 24, 80, 81, 81000),
('hul-17', 'eng-epl-hul', 'Paddy McNair', 'International', 'INT', 'DF', 20, 76, 79, 49000),
('hul-18', 'eng-epl-hul', 'Brooke Norton-Cuffy', 'International', 'INT', 'DF', 32, 81, 82, 89000),
('hul-19', 'eng-epl-hul', 'Konstantinos Tzolakis', 'International', 'INT', 'GK', 28, 75, 76, 41000),
('hul-20', 'eng-epl-hul', 'Óscar Zambrano', 'International', 'INT', 'MF', 25, 74, 75, 33000),
('hul-21', 'eng-epl-hul', 'Elliot Stroud', 'International', 'INT', 'FW', 33, 74, 75, 33000),
('hul-22', 'eng-epl-hul', 'Lucas Herrington', 'International', 'INT', 'DF', 24, 79, 80, 73000),
('hul-23', 'eng-epl-hul', 'Matt Targett', 'International', 'INT', 'DF', 23, 82, 85, 97000),
('hul-24', 'eng-epl-hul', 'Darko Gyabi', 'International', 'INT', 'MF', 23, 82, 85, 97000),
('hul-25', 'eng-epl-hul', 'Matt Crooks', 'International', 'INT', 'MF', 30, 76, 77, 49000),
('hul-26', 'eng-epl-hul', 'Kieran Dowell', 'International', 'INT', 'MF', 29, 79, 80, 73000),
('hul-27', 'eng-epl-hul', 'Regan Slater', 'International', 'INT', 'MF', 22, 74, 77, 33000),
('hul-29', 'eng-epl-hul', 'Lucas Gourna-Douath', 'International', 'INT', 'MF', 31, 79, 80, 73000),
('hul-30', 'eng-epl-hul', 'David Akintola', 'International', 'INT', 'FW', 24, 75, 76, 41000),
('hul-32', 'eng-epl-hul', 'Nobel Mendy', 'International', 'INT', 'DF', 27, 80, 81, 81000),
('hul-33', 'eng-epl-hul', 'Abdülkadir Ömür', 'International', 'INT', 'MF', 24, 77, 78, 57000),
('hul-36', 'eng-epl-hul', 'Christos Mouzakitis', 'International', 'INT', 'MF', 27, 79, 80, 73000),
('hul-42', 'eng-epl-hul', 'Tim Iroegbunam', 'International', 'INT', 'MF', 27, 76, 77, 49000),
('hul-47', 'eng-epl-hul', 'Robinio Vaz', 'International', 'INT', 'FW', 30, 78, 79, 65000),
('hul-50', 'eng-epl-hul', 'Mohamed-Ali Cho', 'International', 'INT', 'FW', 19, 82, 85, 97000),
('hul-99', 'eng-epl-hul', 'Ilyas Ansah', 'International', 'INT', 'FW', 23, 82, 85, 97000);

-- ============================================================
-- Seed Data: Ipswich Town (eng-epl-ips)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, position, age, ovr, pot, wage) VALUES
('ips-01', 'eng-epl-ips', 'Alex Palmer', 'International', 'INT', 'GK', 32, 79, 80, 73000),
('ips-02', 'eng-epl-ips', 'Darnell Furlong', 'International', 'INT', 'DF', 32, 75, 76, 41000),
('ips-03', 'eng-epl-ips', 'Leif Davis', 'International', 'INT', 'DF', 33, 78, 79, 65000),
('ips-04', 'eng-epl-ips', 'Cédric Kipré', 'International', 'INT', 'DF', 27, 76, 77, 49000),
('ips-05', 'eng-epl-ips', 'Azor Matusiwa', 'International', 'INT', 'MF', 26, 82, 83, 97000),
('ips-06', 'eng-epl-ips', 'Issa Diop', 'International', 'INT', 'DF', 24, 77, 78, 57000),
('ips-07', 'eng-epl-ips', 'Abdul Fatawu', 'International', 'INT', 'FW', 29, 75, 76, 41000),
('ips-08', 'eng-epl-ips', 'Sindre Walle Egeli', 'International', 'INT', 'FW', 28, 81, 82, 89000),
('ips-09', 'eng-epl-ips', 'Zian Flemming', 'International', 'INT', 'FW', 26, 75, 76, 41000),
('ips-10', 'eng-epl-ips', 'Julio Enciso', 'International', 'INT', 'FW', 22, 75, 78, 41000),
('ips-11', 'eng-epl-ips', 'Jaden Philogene', 'International', 'INT', 'FW', 26, 79, 80, 73000),
('ips-12', 'eng-epl-ips', 'Florentino Luís', 'International', 'INT', 'MF', 25, 79, 80, 73000),
('ips-14', 'eng-epl-ips', 'Jack Taylor', 'International', 'INT', 'MF', 19, 74, 77, 33000),
('ips-19', 'eng-epl-ips', 'Emersonn', 'International', 'INT', 'FW', 26, 79, 80, 73000),
('ips-20', 'eng-epl-ips', 'Kasey McAteer', 'International', 'INT', 'FW', 31, 79, 80, 73000),
('ips-23', 'eng-epl-ips', 'Saša Lukić', 'International', 'INT', 'MF', 31, 79, 80, 73000),
('ips-24', 'eng-epl-ips', 'Jacob Greaves', 'International', 'INT', 'DF', 33, 79, 80, 73000),
('ips-25', 'eng-epl-ips', 'Exequiel Palacios', 'International', 'INT', 'MF', 28, 76, 77, 49000),
('ips-26', 'eng-epl-ips', 'Dara O''Shea', 'International', 'INT', 'DF', 20, 79, 82, 73000),
('ips-27', 'eng-epl-ips', 'David Button', 'International', 'INT', 'GK', 20, 81, 84, 89000),
('ips-28', 'eng-epl-ips', 'Christian Walton', 'International', 'INT', 'GK', 29, 74, 75, 33000),
('ips-29', 'eng-epl-ips', 'Chuba Akpom', 'International', 'INT', 'FW', 24, 75, 76, 41000),
('ips-32', 'eng-epl-ips', 'Marcelino Núñez', 'International', 'INT', 'MF', 27, 79, 80, 73000),
('ips-33', 'eng-epl-ips', 'Anis Mehmeti', 'International', 'INT', 'FW', 31, 76, 77, 49000),
('ips-37', 'eng-epl-ips', 'Kjell Scherpen', 'International', 'INT', 'GK', 26, 78, 79, 65000),
('ips-38', 'eng-epl-ips', 'Daizen Maeda', 'International', 'INT', 'FW', 27, 79, 80, 73000),
('ips-42', 'eng-epl-ips', 'Abdoul Ouattara', 'International', 'INT', 'DF', 19, 80, 83, 81000),
('ips-47', 'eng-epl-ips', 'Jack Clarke', 'International', 'INT', 'FW', 31, 81, 82, 89000);

-- ============================================================
-- Seed Data: Leeds United (eng-epl-lee)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, position, age, ovr, pot, wage) VALUES
('lee-01', 'eng-epl-lee', 'James Trafford', 'International', 'INT', 'GK', 31, 78, 79, 65000),
('lee-02', 'eng-epl-lee', 'Jayden Bogle', 'International', 'INT', 'DF', 26, 82, 83, 97000),
('lee-03', 'eng-epl-lee', 'Gabriel Gudmundsson', 'International', 'INT', 'DF', 23, 81, 84, 89000),
('lee-04', 'eng-epl-lee', 'Ethan Ampadu', 'International', 'INT', 'MF', 28, 77, 78, 57000),
('lee-05', 'eng-epl-lee', 'Tarik Muharemović', 'International', 'INT', 'DF', 22, 80, 83, 81000),
('lee-06', 'eng-epl-lee', 'Joe Rodon', 'International', 'INT', 'DF', 26, 76, 77, 49000),
('lee-07', 'eng-epl-lee', 'Daniel James', 'International', 'INT', 'MF', 31, 81, 82, 89000),
('lee-08', 'eng-epl-lee', 'Sean Longstaff', 'International', 'INT', 'MF', 28, 81, 82, 89000),
('lee-09', 'eng-epl-lee', 'Dominic Calvert-Lewin', 'International', 'INT', 'FW', 26, 77, 78, 57000),
('lee-10', 'eng-epl-lee', 'Harry Wilson', 'International', 'INT', 'MF', 19, 82, 85, 97000),
('lee-11', 'eng-epl-lee', 'Brenden Aaronson', 'International', 'INT', 'MF', 21, 78, 81, 65000),
('lee-14', 'eng-epl-lee', 'Lukas Nmecha', 'International', 'INT', 'FW', 20, 78, 81, 65000),
('lee-15', 'eng-epl-lee', 'Jaka Bijol', 'International', 'INT', 'DF', 31, 76, 77, 49000),
('lee-16', 'eng-epl-lee', 'Michael Zetterer', 'International', 'INT', 'GK', 29, 77, 78, 57000),
('lee-18', 'eng-epl-lee', 'Anton Stach', 'International', 'INT', 'MF', 31, 77, 78, 57000),
('lee-19', 'eng-epl-lee', 'Noah Okafor', 'International', 'INT', 'FW', 33, 76, 77, 49000),
('lee-21', 'eng-epl-lee', 'Alex Cairns', 'International', 'INT', 'GK', 21, 82, 85, 97000),
('lee-22', 'eng-epl-lee', 'Ao Tanaka', 'International', 'INT', 'MF', 28, 79, 80, 73000),
('lee-23', 'eng-epl-lee', 'Jean-Mattéo Bahoya', 'International', 'INT', 'FW', 32, 81, 82, 89000),
('lee-24', 'eng-epl-lee', 'James Justin', 'International', 'INT', 'DF', 31, 75, 76, 41000),
('lee-26', 'eng-epl-lee', 'Melvin Bard', 'International', 'INT', 'DF', 22, 81, 84, 89000),
('lee-30', 'eng-epl-lee', 'Nico Elvedi', 'International', 'INT', 'DF', 31, 77, 78, 57000),
('lee-44', 'eng-epl-lee', 'Ilia Gruev', 'International', 'INT', 'MF', 20, 79, 82, 73000),
('lee-99', 'eng-epl-lee', 'Mateo Joseph', 'International', 'INT', 'FW', 21, 79, 82, 73000);

-- ============================================================
-- Seed Data: Liverpool (eng-epl-liv)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, position, age, ovr, pot, wage) VALUES
('liv-01', 'eng-epl-liv', 'Alisson Becker', 'International', 'INT', 'GK', 29, 80, 81, 81000),
('liv-02', 'eng-epl-liv', 'Joe Gomez', 'International', 'INT', 'DF', 23, 79, 82, 73000),
('liv-03', 'eng-epl-liv', 'Wataru Endo', 'International', 'INT', 'MF', 27, 82, 83, 97000),
('liv-04', 'eng-epl-liv', 'Virgil van Dijk', 'International', 'INT', 'DF', 22, 78, 81, 65000),
('liv-05', 'eng-epl-liv', 'Jérémy Jacquet', 'International', 'INT', 'DF', 24, 80, 81, 81000),
('liv-06', 'eng-epl-liv', 'Milos Kerkez', 'International', 'INT', 'DF', 27, 76, 77, 49000),
('liv-07', 'eng-epl-liv', 'Florian Wirtz', 'International', 'INT', 'MF', 27, 81, 82, 89000),
('liv-08', 'eng-epl-liv', 'Dominik Szoboszlai', 'International', 'INT', 'MF', 25, 76, 77, 49000),
('liv-09', 'eng-epl-liv', 'Alexander Isak', 'International', 'INT', 'FW', 20, 77, 80, 57000),
('liv-10', 'eng-epl-liv', 'Alexis Mac Allister', 'International', 'INT', 'MF', 29, 80, 81, 81000),
('liv-12', 'eng-epl-liv', 'Conor Bradley', 'International', 'INT', 'DF', 32, 82, 83, 97000),
('liv-14', 'eng-epl-liv', 'Federico Chiesa', 'International', 'INT', 'FW', 23, 81, 84, 89000),
('liv-15', 'eng-epl-liv', 'Giovanni Leoni', 'International', 'INT', 'DF', 29, 76, 77, 49000),
('liv-18', 'eng-epl-liv', 'Cody Gakpo', 'International', 'INT', 'FW', 32, 78, 79, 65000),
('liv-21', 'eng-epl-liv', 'Kostas Tsimikas', 'International', 'INT', 'DF', 33, 82, 83, 97000),
('liv-22', 'eng-epl-liv', 'Hugo Ekitike', 'International', 'INT', 'FW', 29, 76, 77, 49000),
('liv-23', 'eng-epl-liv', 'Víctor Muñoz', 'International', 'INT', 'FW', 25, 80, 81, 81000),
('liv-25', 'eng-epl-liv', 'Giorgi Mamardashvili', 'International', 'INT', 'GK', 31, 77, 78, 57000),
('liv-28', 'eng-epl-liv', 'Freddie Woodman', 'International', 'INT', 'GK', 24, 81, 82, 89000),
('liv-29', 'eng-epl-liv', 'Bradley Barcola', 'International', 'INT', 'FW', 31, 75, 76, 41000),
('liv-30', 'eng-epl-liv', 'Jeremie Frimpong', 'International', 'INT', 'DF', 21, 76, 79, 49000),
('liv-33', 'eng-epl-liv', 'Ronald Araújo', 'International', 'INT', 'DF', 25, 79, 80, 73000),
('liv-38', 'eng-epl-liv', 'Ryan Gravenberch', 'International', 'INT', 'MF', 29, 82, 83, 97000),
('liv-42', 'eng-epl-liv', 'Trey Nyoni', 'International', 'INT', 'MF', 26, 80, 81, 81000),
('liv-53', 'eng-epl-liv', 'James McConnell', 'International', 'INT', 'MF', 19, 79, 82, 73000),
('liv-56', 'eng-epl-liv', 'Vítězslav Jaroš', 'International', 'INT', 'GK', 33, 74, 75, 33000),
('liv-73', 'eng-epl-liv', 'Rio Ngumoha', 'International', 'INT', 'FW', 26, 80, 81, 81000),
('liv-95', 'eng-epl-liv', 'Harvey Davies', 'International', 'INT', 'GK', 27, 79, 80, 73000);

-- ============================================================
-- Seed Data: Manchester City (eng-epl-mci)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, position, age, ovr, pot, wage) VALUES
('mci-01', 'eng-epl-mci', 'Gianluigi Donnarumma', 'International', 'INT', 'GK', 25, 75, 76, 41000),
('mci-03', 'eng-epl-mci', 'Rúben Dias', 'International', 'INT', 'DF', 24, 75, 76, 41000),
('mci-05', 'eng-epl-mci', 'Elliot Anderson', 'International', 'INT', 'MF', 32, 78, 79, 65000),
('mci-06', 'eng-epl-mci', 'Marc Guéhi', 'International', 'INT', 'DF', 29, 79, 80, 73000),
('mci-07', 'eng-epl-mci', 'Iliman Ndiaye', 'International', 'INT', 'FW', 29, 74, 75, 33000),
('mci-08', 'eng-epl-mci', 'Mateo Kovačić', 'International', 'INT', 'MF', 26, 82, 83, 97000),
('mci-09', 'eng-epl-mci', 'Erling Haaland', 'International', 'INT', 'FW', 28, 78, 79, 65000),
('mci-10', 'eng-epl-mci', 'Rayan Cherki', 'International', 'INT', 'MF', 32, 78, 79, 65000),
('mci-11', 'eng-epl-mci', 'Jérémy Doku', 'International', 'INT', 'FW', 22, 82, 85, 97000),
('mci-13', 'eng-epl-mci', 'Marcus Bettinelli', 'International', 'INT', 'GK', 33, 80, 81, 81000),
('mci-17', 'eng-epl-mci', 'Enzo Fernández', 'International', 'INT', 'MF', 25, 82, 83, 97000),
('mci-21', 'eng-epl-mci', 'Rayan Aït-Nouri', 'International', 'INT', 'DF', 20, 77, 80, 57000),
('mci-22', 'eng-epl-mci', 'Vitor Reis', 'International', 'INT', 'DF', 32, 76, 77, 49000),
('mci-24', 'eng-epl-mci', 'Joško Gvardiol', 'International', 'INT', 'DF', 24, 82, 83, 97000),
('mci-27', 'eng-epl-mci', 'Matheus Nunes', 'International', 'INT', 'DF', 22, 81, 84, 89000),
('mci-28', 'eng-epl-mci', 'Gerónimo Rulli', 'International', 'INT', 'GK', 22, 78, 81, 65000),
('mci-32', 'eng-epl-mci', 'Ayyoub Bouaddi', 'International', 'INT', 'MF', 26, 80, 81, 81000),
('mci-33', 'eng-epl-mci', 'Nico O''Reilly', 'International', 'INT', 'MF', 27, 80, 81, 81000),
('mci-37', 'eng-epl-mci', 'Allan', 'International', 'INT', 'FW', 23, 76, 79, 49000),
('mci-42', 'eng-epl-mci', 'Antoine Semenyo', 'International', 'INT', 'FW', 19, 76, 79, 49000),
('mci-45', 'eng-epl-mci', 'Abdukodir Khusanov', 'International', 'INT', 'DF', 30, 81, 82, 89000),
('mci-47', 'eng-epl-mci', 'Phil Foden', 'International', 'INT', 'MF', 24, 81, 82, 89000),
('mci-56', 'eng-epl-mci', 'Ryan McAidoo', 'International', 'INT', 'FW', 19, 74, 77, 33000),
('mci-59', 'eng-epl-mci', 'Josh Wilson-Esbrand', 'International', 'INT', 'DF', 28, 78, 79, 65000),
('mci-61', 'eng-epl-mci', 'Kaden Braithwaite', 'International', 'INT', 'DF', 33, 81, 82, 89000),
('mci-75', 'eng-epl-mci', 'Floyd Samba', 'International', 'INT', 'MF', 33, 74, 75, 33000),
('mci-82', 'eng-epl-mci', 'Rico Lewis', 'International', 'INT', 'DF', 29, 77, 78, 57000);

-- ============================================================
-- Seed Data: Manchester United (eng-epl-mun)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, position, age, ovr, pot, wage) VALUES
('mun-01', 'eng-epl-mun', 'Senne Lammens', 'International', 'INT', 'GK', 26, 78, 79, 65000),
('mun-02', 'eng-epl-mun', 'Diogo Dalot', 'International', 'INT', 'DF', 26, 79, 80, 73000),
('mun-03', 'eng-epl-mun', 'Noussair Mazraoui', 'International', 'INT', 'DF', 21, 76, 79, 49000),
('mun-04', 'eng-epl-mun', 'Matthijs de Ligt', 'International', 'INT', 'DF', 22, 76, 79, 49000),
('mun-05', 'eng-epl-mun', 'Harry Maguire', 'International', 'INT', 'DF', 30, 82, 83, 97000),
('mun-06', 'eng-epl-mun', 'Lisandro Martínez', 'International', 'INT', 'DF', 24, 78, 79, 65000),
('mun-07', 'eng-epl-mun', 'Mason Mount', 'International', 'INT', 'MF', 25, 77, 78, 57000),
('mun-08', 'eng-epl-mun', 'Bruno Fernandes', 'International', 'INT', 'MF', 20, 77, 80, 57000),
('mun-09', 'eng-epl-mun', 'Marcus Rashford', 'International', 'INT', 'FW', 30, 74, 75, 33000),
('mun-10', 'eng-epl-mun', 'Matheus Cunha', 'International', 'INT', 'FW', 31, 77, 78, 57000),
('mun-11', 'eng-epl-mun', 'Joshua Zirkzee', 'International', 'INT', 'FW', 22, 77, 80, 57000),
('mun-12', 'eng-epl-mun', 'Karl Darlow', 'International', 'INT', 'GK', 25, 82, 83, 97000),
('mun-13', 'eng-epl-mun', 'Patrick Dorgu', 'International', 'INT', 'DF', 31, 82, 83, 97000),
('mun-15', 'eng-epl-mun', 'Leny Yoro', 'International', 'INT', 'DF', 28, 81, 82, 89000),
('mun-16', 'eng-epl-mun', 'Amad Diallo', 'International', 'INT', 'FW', 26, 74, 75, 33000),
('mun-17', 'eng-epl-mun', 'Andrey Santos', 'International', 'INT', 'MF', 19, 80, 83, 81000),
('mun-18', 'eng-epl-mun', 'Youri Tielemans', 'International', 'INT', 'MF', 31, 80, 81, 81000),
('mun-19', 'eng-epl-mun', 'Bryan Mbeumo', 'International', 'INT', 'FW', 23, 82, 85, 97000),
('mun-20', 'eng-epl-mun', 'Carlos Baleba', 'International', 'INT', 'MF', 29, 81, 82, 89000),
('mun-22', 'eng-epl-mun', 'Tom Heaton', 'International', 'INT', 'GK', 20, 79, 82, 73000),
('mun-23', 'eng-epl-mun', 'Luke Shaw', 'International', 'INT', 'DF', 32, 79, 80, 73000),
('mun-25', 'eng-epl-mun', 'Manuel Ugarte', 'International', 'INT', 'MF', 33, 79, 80, 73000),
('mun-26', 'eng-epl-mun', 'Ayden Heaven', 'International', 'INT', 'DF', 31, 75, 76, 41000),
('mun-30', 'eng-epl-mun', 'Benjamin Šeško', 'International', 'INT', 'FW', 29, 78, 79, 65000),
('mun-31', 'eng-epl-mun', 'Shea Lacey', 'International', 'INT', 'FW', 24, 79, 80, 73000),
('mun-37', 'eng-epl-mun', 'Kobbie Mainoo', 'International', 'INT', 'MF', 29, 78, 79, 65000),
('mun-38', 'eng-epl-mun', 'Jack Fletcher', 'International', 'INT', 'MF', 19, 77, 80, 57000),
('mun-39', 'eng-epl-mun', 'Tyler Fletcher', 'International', 'INT', 'MF', 30, 79, 80, 73000),
('mun-41', 'eng-epl-mun', 'Harry Amass', 'International', 'INT', 'DF', 21, 76, 79, 49000),
('mun-45', 'eng-epl-mun', 'Dermot Mee', 'International', 'INT', 'GK', 26, 78, 79, 65000);

-- ============================================================
-- Seed Data: Newcastle United (eng-epl-new)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, position, age, ovr, pot, wage) VALUES
('new-01', 'eng-epl-new', 'Nick Pope', 'International', 'INT', 'GK', 31, 79, 80, 73000),
('new-02', 'eng-epl-new', 'Tino Livramento', 'International', 'INT', 'DF', 28, 77, 78, 57000),
('new-03', 'eng-epl-new', 'Lewis Hall', 'International', 'INT', 'DF', 24, 76, 77, 49000),
('new-04', 'eng-epl-new', 'Sven Botman', 'International', 'INT', 'DF', 20, 82, 85, 97000),
('new-05', 'eng-epl-new', 'Fabian Schär', 'International', 'INT', 'DF', 31, 82, 83, 97000),
('new-06', 'eng-epl-new', 'Nico González', 'International', 'INT', 'MF', 30, 76, 77, 49000),
('new-07', 'eng-epl-new', 'Joelinton', 'International', 'INT', 'FW', 27, 80, 81, 81000),
('new-08', 'eng-epl-new', 'Aladji Bamba', 'International', 'INT', 'MF', 24, 79, 80, 73000),
('new-09', 'eng-epl-new', 'Yoane Wissa', 'International', 'INT', 'FW', 19, 75, 78, 41000),
('new-10', 'eng-epl-new', 'William Osula', 'International', 'INT', 'FW', 20, 78, 81, 65000),
('new-11', 'eng-epl-new', 'Harvey Barnes', 'International', 'INT', 'FW', 26, 80, 81, 81000),
('new-12', 'eng-epl-new', 'Malick Thiaw', 'International', 'INT', 'DF', 19, 75, 78, 41000),
('new-14', 'eng-epl-new', 'Sean Steur', 'International', 'INT', 'MF', 26, 80, 81, 81000),
('new-17', 'eng-epl-new', 'Bazoumana Touré', 'International', 'INT', 'FW', 20, 80, 83, 81000),
('new-19', 'eng-epl-new', 'Anthony Elanga', 'International', 'INT', 'FW', 31, 76, 77, 49000),
('new-20', 'eng-epl-new', 'M. Fernandez-Pardo', 'International', 'INT', 'FW', 25, 78, 79, 65000),
('new-21', 'eng-epl-new', 'Lukáš Horníček', 'International', 'INT', 'GK', 21, 75, 78, 41000),
('new-23', 'eng-epl-new', 'Jacob Murphy', 'International', 'INT', 'MF', 20, 74, 77, 33000),
('new-24', 'eng-epl-new', 'Ewen Jaouen', 'International', 'INT', 'GK', 24, 82, 83, 97000),
('new-28', 'eng-epl-new', 'Joe Willock', 'International', 'INT', 'MF', 20, 79, 82, 73000),
('new-29', 'eng-epl-new', 'Mark Gillespie', 'International', 'INT', 'GK', 21, 77, 80, 57000),
('new-33', 'eng-epl-new', 'Dan Burn', 'International', 'INT', 'DF', 27, 77, 78, 57000),
('new-37', 'eng-epl-new', 'Amar Dedić', 'International', 'INT', 'DF', 24, 79, 80, 73000),
('new-41', 'eng-epl-new', 'Jacob Ramsey', 'International', 'INT', 'MF', 31, 80, 81, 81000),
('new-67', 'eng-epl-new', 'Lewis Miley', 'International', 'INT', 'MF', 28, 77, 78, 57000);

-- ============================================================
-- Seed Data: Nottingham Forest (eng-epl-nfo)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, position, age, ovr, pot, wage) VALUES
('nfo-02', 'eng-epl-nfo', 'Ousmane Diomande', 'International', 'INT', 'DF', 19, 75, 78, 41000),
('nfo-03', 'eng-epl-nfo', 'Neco Williams', 'International', 'INT', 'DF', 20, 75, 78, 41000),
('nfo-05', 'eng-epl-nfo', 'Murillo', 'International', 'INT', 'DF', 33, 75, 76, 41000),
('nfo-06', 'eng-epl-nfo', 'Ibrahim Sangaré', 'International', 'INT', 'MF', 28, 81, 82, 89000),
('nfo-07', 'eng-epl-nfo', 'Callum Hudson-Odoi', 'International', 'INT', 'FW', 32, 76, 77, 49000),
('nfo-08', 'eng-epl-nfo', 'Nicolás Domínguez', 'International', 'INT', 'MF', 26, 81, 82, 89000),
('nfo-09', 'eng-epl-nfo', 'Chris Wood', 'International', 'INT', 'FW', 20, 79, 82, 73000),
('nfo-10', 'eng-epl-nfo', 'Morgan Gibbs-White', 'International', 'INT', 'MF', 24, 77, 78, 57000),
('nfo-11', 'eng-epl-nfo', 'Igor Jesus', 'International', 'INT', 'FW', 19, 76, 79, 49000),
('nfo-12', 'eng-epl-nfo', 'John Victor', 'International', 'INT', 'GK', 33, 77, 78, 57000),
('nfo-14', 'eng-epl-nfo', 'Dan Ndoye', 'International', 'INT', 'FW', 33, 74, 75, 33000),
('nfo-15', 'eng-epl-nfo', 'Arnaud Kalimuendo', 'International', 'INT', 'FW', 20, 78, 81, 65000),
('nfo-19', 'eng-epl-nfo', 'Liam Delap', 'International', 'INT', 'FW', 24, 79, 80, 73000),
('nfo-21', 'eng-epl-nfo', 'Xaver Schlager', 'International', 'INT', 'MF', 26, 80, 81, 81000),
('nfo-22', 'eng-epl-nfo', 'Ryan Yates', 'International', 'INT', 'MF', 26, 78, 79, 65000),
('nfo-23', 'eng-epl-nfo', 'Jair Cunha', 'International', 'INT', 'DF', 21, 82, 85, 97000),
('nfo-24', 'eng-epl-nfo', 'James McAtee', 'International', 'INT', 'MF', 22, 82, 85, 97000),
('nfo-25', 'eng-epl-nfo', 'Luca Netz', 'International', 'INT', 'DF', 25, 78, 79, 65000),
('nfo-26', 'eng-epl-nfo', 'Matz Sels', 'International', 'INT', 'GK', 25, 79, 80, 73000),
('nfo-27', 'eng-epl-nfo', 'Daniel Muñoz', 'International', 'INT', 'DF', 19, 77, 80, 57000),
('nfo-31', 'eng-epl-nfo', 'Nikola Milenković', 'International', 'INT', 'DF', 25, 76, 77, 49000),
('nfo-33', 'eng-epl-nfo', 'Steven Benda', 'International', 'INT', 'GK', 23, 80, 83, 81000),
('nfo-34', 'eng-epl-nfo', 'Ola Aina', 'International', 'INT', 'DF', 31, 79, 80, 73000),
('nfo-37', 'eng-epl-nfo', 'Nicolò Savona', 'International', 'INT', 'DF', 30, 76, 77, 49000);

-- ============================================================
-- Seed Data: Sunderland (eng-epl-sun)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, position, age, ovr, pot, wage) VALUES
('sun-04', 'eng-epl-sun', 'Kevin Danso', 'International', 'INT', 'DF', 19, 78, 81, 65000),
('sun-05', 'eng-epl-sun', 'Daniel Ballard', 'International', 'INT', 'DF', 26, 78, 79, 65000),
('sun-06', 'eng-epl-sun', 'Dayann Methalie', 'International', 'INT', 'DF', 24, 82, 83, 97000),
('sun-07', 'eng-epl-sun', 'Chemsdine Talbi', 'International', 'INT', 'FW', 20, 74, 77, 33000),
('sun-08', 'eng-epl-sun', 'Alan Browne', 'International', 'INT', 'MF', 23, 75, 78, 41000),
('sun-09', 'eng-epl-sun', 'Brian Brobbey', 'International', 'INT', 'FW', 21, 82, 85, 97000),
('sun-10', 'eng-epl-sun', 'Nilson Angulo', 'International', 'INT', 'FW', 24, 77, 78, 57000),
('sun-11', 'eng-epl-sun', 'Chris Rigg', 'International', 'INT', 'MF', 33, 74, 75, 33000),
('sun-12', 'eng-epl-sun', 'Thomas Meunier', 'International', 'INT', 'DF', 23, 77, 80, 57000),
('sun-13', 'eng-epl-sun', 'Luke O''Nien', 'International', 'INT', 'MF', 23, 74, 77, 33000),
('sun-14', 'eng-epl-sun', 'Romaine Mundle', 'International', 'INT', 'FW', 32, 81, 82, 89000),
('sun-15', 'eng-epl-sun', 'Omar Alderete', 'International', 'INT', 'DF', 33, 78, 79, 65000),
('sun-17', 'eng-epl-sun', 'Reinildo', 'International', 'INT', 'DF', 23, 75, 78, 41000),
('sun-18', 'eng-epl-sun', 'Wilson Isidor', 'International', 'INT', 'FW', 24, 81, 82, 89000),
('sun-19', 'eng-epl-sun', 'Habib Diarra', 'International', 'INT', 'MF', 33, 76, 77, 49000),
('sun-20', 'eng-epl-sun', 'Nordi Mukiele', 'International', 'INT', 'DF', 30, 77, 78, 57000),
('sun-21', 'eng-epl-sun', 'Simon Moore', 'International', 'INT', 'GK', 23, 75, 78, 41000),
('sun-22', 'eng-epl-sun', 'Robin Roefs', 'International', 'INT', 'GK', 25, 76, 77, 49000),
('sun-27', 'eng-epl-sun', 'Noah Sadiki', 'International', 'INT', 'MF', 20, 78, 81, 65000),
('sun-28', 'eng-epl-sun', 'Enzo Le Fée', 'International', 'INT', 'MF', 27, 76, 77, 49000),
('sun-29', 'eng-epl-sun', 'Jules Ahoka', 'International', 'INT', 'MF', 33, 75, 76, 41000),
('sun-31', 'eng-epl-sun', 'Melker Ellborg', 'International', 'INT', 'GK', 20, 77, 80, 57000),
('sun-32', 'eng-epl-sun', 'Trai Hume', 'International', 'INT', 'DF', 23, 80, 83, 81000),
('sun-34', 'eng-epl-sun', 'Granit Xhaka', 'International', 'INT', 'MF', 27, 78, 79, 65000),
('sun-37', 'eng-epl-sun', 'Jocelin Ta Bi', 'International', 'INT', 'FW', 29, 80, 81, 81000),
('sun-39', 'eng-epl-sun', 'Malick Fofana', 'International', 'INT', 'FW', 32, 81, 82, 89000),
('sun-42', 'eng-epl-sun', 'Aji Alese', 'International', 'INT', 'DF', 19, 78, 81, 65000),
('sun-46', 'eng-epl-sun', 'Abdoullah Ba', 'International', 'INT', 'MF', 26, 81, 82, 89000),
('sun-99', 'eng-epl-sun', 'Juan Riquelme Angulo', 'International', 'INT', 'FW', 24, 82, 83, 97000);

-- ============================================================
-- Seed Data: Tottenham Hotspur (eng-epl-tot)
-- ============================================================
INSERT INTO tb_players (id, club_id, name, nationality, nationality_iso, position, age, ovr, pot, wage) VALUES
('tot-03', 'eng-epl-tot', 'Andy Robertson', 'International', 'INT', 'DF', 28, 76, 77, 53000),
('tot-04', 'eng-epl-tot', 'Tosin Adarabioyo', 'International', 'INT', 'DF', 29, 77, 78, 61000),
('tot-05', 'eng-epl-tot', 'Marcos Senesi', 'International', 'INT', 'DF', 23, 79, 82, 77000),
('tot-06', 'eng-epl-tot', 'Jan Paul van Hecke', 'International', 'INT', 'DF', 33, 78, 79, 69000),
('tot-07', 'eng-epl-tot', 'Xavi Simons', 'International', 'INT', 'MF', 23, 81, 84, 93000),
('tot-08', 'eng-epl-tot', 'Conor Gallagher', 'International', 'INT', 'MF', 22, 77, 80, 61000),
('tot-09', 'eng-epl-tot', 'Richarlison', 'International', 'INT', 'FW', 28, 82, 83, 101000),
('tot-10', 'eng-epl-tot', 'James Maddison', 'International', 'INT', 'MF', 28, 84, 85, 117000),
('tot-11', 'eng-epl-tot', 'Mathys Tel', 'International', 'INT', 'FW', 28, 79, 80, 77000),
('tot-13', 'eng-epl-tot', 'Destiny Udogie', 'International', 'INT', 'DF', 19, 78, 81, 69000),
('tot-14', 'eng-epl-tot', 'Archie Gray', 'International', 'INT', 'MF', 28, 84, 85, 117000),
('tot-15', 'eng-epl-tot', 'Lucas Bergvall', 'International', 'INT', 'MF', 31, 77, 78, 61000),
('tot-16', 'eng-epl-tot', 'Sandro Tonali', 'International', 'INT', 'MF', 22, 80, 83, 85000),
('tot-17', 'eng-epl-tot', 'Sávio', 'International', 'INT', 'FW', 25, 82, 83, 101000),
('tot-18', 'eng-epl-tot', 'Mateus Fernandes', 'International', 'INT', 'MF', 33, 83, 84, 109000),
('tot-19', 'eng-epl-tot', 'Dominic Solanke', 'International', 'INT', 'FW', 24, 84, 85, 117000),
('tot-20', 'eng-epl-tot', 'Mohammed Kudus', 'International', 'INT', 'FW', 33, 79, 80, 77000),
('tot-21', 'eng-epl-tot', 'Dejan Kulusevski', 'International', 'INT', 'FW', 32, 78, 79, 69000),
('tot-22', 'eng-epl-tot', 'Omar Marmoush', 'International', 'INT', 'FW', 19, 83, 86, 109000),
('tot-23', 'eng-epl-tot', 'Pedro Porro', 'International', 'INT', 'DF', 32, 77, 78, 61000),
('tot-27', 'eng-epl-tot', 'Mykhailo Mudryk', 'International', 'INT', 'FW', 32, 83, 84, 109000),
('tot-28', 'eng-epl-tot', 'Wilson Odobert', 'International', 'INT', 'FW', 25, 77, 78, 61000),
('tot-30', 'eng-epl-tot', 'Rodrigo Bentancur', 'International', 'INT', 'MF', 24, 77, 78, 61000),
('tot-31', 'eng-epl-tot', 'Antonín Kinský', 'International', 'INT', 'GK', 22, 81, 84, 93000),
('tot-33', 'eng-epl-tot', 'Ben Davies', 'International', 'INT', 'DF', 26, 83, 84, 109000),
('tot-37', 'eng-epl-tot', 'Micky van de Ven', 'International', 'INT', 'DF', 33, 79, 80, 77000),
('tot-39', 'eng-epl-tot', 'Martin Dúbravka', 'International', 'INT', 'GK', 33, 77, 78, 61000),
('tot-40', 'eng-epl-tot', 'Brandon Austin', 'International', 'INT', 'GK', 21, 76, 79, 53000);
