-- Spain - La Liga
-- Participant set: 2026–27 La Liga
-- Source: https://en.wikipedia.org/wiki/2026%E2%80%9327_La_Liga
-- OVR, budgets, facilities, kits, founding year (0 = unavailable), and unspecified venue data are game estimates/defaults.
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
  ucl BOOLEAN NOT NULL DEFAULT FALSE,
  uel BOOLEAN NOT NULL DEFAULT FALSE,
  uecl BOOLEAN NOT NULL DEFAULT FALSE,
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

INSERT INTO tb_league (id, country, league, tier, club_name, shortname, ovr, transfer_budget, stadium_name, kit_home_style, kit_away_style, kit_third_style, board_expectation, prediction, based_city, reputation_label, founded, nickname, board_culture, supporter_culture, club_status, owner_status, finances, stadium_capacity, training_facilities, youth_facilities, cup_competitions, notable_rivals, transfer_policy) VALUES
('esp-ll-alaves', 'Spain', 'La Liga', 1, 'Alavés', 'ALA', 73, 34500000, 'Campo de Fútbol de Mendizorrotza', '#C8102E', '#15803D', '#F97316', 'Mid-table', 'Predicted to finish around 15th', 'Alavés', 'National', 0, 'Alavés', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '19,840 all-seater', 6, 5, 'Copa del Rey', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('esp-ll-athleticbilbao', 'Spain', 'La Liga', 1, 'Athletic Bilbao', 'ATH', 82, 48000000, 'Estadio San Mamés', '#1D4ED8', '#F8FAFC', '#0F766E', 'Continental Qualification', 'Predicted to finish around 4th', 'Athletic Bilbao', 'Continental', 0, 'Athletic Bilbao', 'high', 'med', 'Professional', 'Ambitious', 'Rich', 'Not listed', 8, 7, 'Copa del Rey', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('esp-ll-atleticomadrid', 'Spain', 'La Liga', 1, 'Atlético Madrid', 'ATL', 87, 55500000, 'Estadio Riyadh Air Metropolitano', '#FACC15', '#7C3AED', '#6B7280', 'Continental Qualification', 'Predicted to finish around 3rd', 'Atlético Madrid', 'Worldwide', 0, 'Atlético Madrid', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '70,813 all-seater', 9, 8, 'Copa del Rey', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('esp-ll-barcelona', 'Spain', 'La Liga', 1, 'Barcelona', 'BAR', 89, 58500000, 'Spotify Camp Nou', '#111827', '#F97316', '#38BDF8', 'Title Challengers', 'Predicted to finish around 2nd', 'Barcelona', 'Worldwide', 0, 'Barcelona', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '62,652 all-seater', 9, 8, 'Copa del Rey', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('esp-ll-celtavigo', 'Spain', 'La Liga', 1, 'Celta Vigo', 'CEL', 73, 34500000, 'Estadio ABANCA Balaídos', '#15803D', '#0F766E', '#DC2626', 'Mid-table', 'Predicted to finish around 16th', 'Celta Vigo', 'National', 0, 'Celta Vigo', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '24,870 all-seater', 6, 5, 'Copa del Rey', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('esp-ll-deportivoacoruna', 'Spain', 'La Liga', 1, 'Deportivo A Coruña', 'DEP', 74, 36000000, 'Estadio ABANCA-Riazor', '#F8FAFC', '#6B7280', '#C8102E', 'Mid-table', 'Predicted to finish around 13th', 'Deportivo A Coruña', 'National', 0, 'Deportivo A Coruña', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '32,660 all-seater', 6, 5, 'Copa del Rey', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('esp-ll-elche', 'Spain', 'La Liga', 1, 'Elche', 'ELC', 73, 34500000, 'Estadio Martínez Valero', '#7C3AED', '#38BDF8', '#1D4ED8', 'Mid-table', 'Predicted to finish around 17th', 'Elche', 'National', 0, 'Elche', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '31,388 all-seater', 6, 5, 'Copa del Rey', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('esp-ll-espanyol', 'Spain', 'La Liga', 1, 'Espanyol', 'ESP', 75, 37500000, 'Estadi Cornellà-El Prat', '#F97316', '#DC2626', '#FACC15', 'Top half', 'Predicted to finish around 10th', 'Espanyol', 'National', 0, 'Espanyol', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '37,776 all-seater', 7, 6, 'Copa del Rey', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('esp-ll-getafe', 'Spain', 'La Liga', 1, 'Getafe', 'GET', 75, 37500000, 'Estadio Coliseum', '#0F766E', '#C8102E', '#111827', 'Mid-table', 'Predicted to finish around 11th', 'Getafe', 'National', 0, 'Getafe', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '16,500 all-seater', 7, 6, 'Copa del Rey', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('esp-ll-levante', 'Spain', 'La Liga', 1, 'Levante', 'LEV', 76, 39000000, 'Estadi Ciutat de València', '#6B7280', '#1D4ED8', '#15803D', 'Top half', 'Predicted to finish around 9th', 'Levante', 'National', 0, 'Levante', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '26,354 all-seater', 7, 6, 'Copa del Rey', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('esp-ll-malaga', 'Spain', 'La Liga', 1, 'Málaga', 'MAL', 74, 36000000, 'Estadio La Rosaleda', '#38BDF8', '#FACC15', '#F8FAFC', 'Mid-table', 'Predicted to finish around 14th', 'Málaga', 'National', 0, 'Málaga', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '30,044 all-seater', 6, 5, 'Copa del Rey', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('esp-ll-osasuna', 'Spain', 'La Liga', 1, 'Osasuna', 'OSA', 72, 33000000, 'Estadio El Sadar', '#DC2626', '#111827', '#7C3AED', 'Avoid relegation', 'Predicted to finish around 19th', 'Osasuna', 'National', 0, 'Osasuna', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '23,576 all-seater', 6, 5, 'Copa del Rey', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('esp-ll-racingsantander', 'Spain', 'La Liga', 1, 'Racing Santander', 'RAC', 73, 34500000, 'Campos de Sport de El Sardinero', '#C8102E', '#15803D', '#F97316', 'Avoid relegation', 'Predicted to finish around 18th', 'Racing Santander', 'National', 0, 'Racing Santander', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '22,308 all-seater', 6, 5, 'Copa del Rey', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('esp-ll-rayovallecano', 'Spain', 'La Liga', 1, 'Rayo Vallecano', 'RAY', 72, 33000000, 'Campo de Fútbol de Vallecas', '#1D4ED8', '#F8FAFC', '#0F766E', 'Avoid relegation', 'Predicted to finish around 20th', 'Rayo Vallecano', 'National', 0, 'Rayo Vallecano', 'low', 'med', 'Professional', 'Ambitious', 'Secure', 'Not listed', 6, 5, 'Copa del Rey', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('esp-ll-realbetis', 'Spain', 'La Liga', 1, 'Real Betis', 'REA', 80, 45000000, 'Estadio La Cartuja de Sevilla', '#FACC15', '#7C3AED', '#6B7280', 'Continental Qualification', 'Predicted to finish around 6th', 'Real Betis', 'Continental', 0, 'Real Betis', 'med', 'med', 'Professional', 'Ambitious', 'Rich', '70,000 all-seater', 8, 7, 'Copa del Rey', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('esp-ll-realmadrid', 'Spain', 'La Liga', 1, 'Real Madrid', 'REA2', 90, 60000000, 'Bernabéu', '#111827', '#F97316', '#38BDF8', 'Title Challengers', 'Predicted to finish around 1st', 'Real Madrid', 'Worldwide', 0, 'Real Madrid', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '83,186 all-seater', 10, 9, 'Copa del Rey', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('esp-ll-realsociedad', 'Spain', 'La Liga', 1, 'Real Sociedad', 'REA3', 80, 45000000, 'Reale Arena', '#15803D', '#0F766E', '#DC2626', 'Top half', 'Predicted to finish around 7th', 'Real Sociedad', 'Continental', 0, 'Real Sociedad', 'med', 'med', 'Professional', 'Ambitious', 'Rich', '39,313 all-seater', 8, 7, 'Copa del Rey', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('esp-ll-sevilla', 'Spain', 'La Liga', 1, 'Sevilla', 'SEV', 80, 45000000, 'Estadio Ramón Sánchez-Pizjuán', '#F8FAFC', '#6B7280', '#C8102E', 'Top half', 'Predicted to finish around 8th', 'Sevilla', 'Continental', 0, 'Sevilla', 'med', 'med', 'Professional', 'Ambitious', 'Rich', '43,883 all-seater', 8, 7, 'Copa del Rey', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('esp-ll-valencia', 'Spain', 'La Liga', 1, 'Valencia', 'VAL', 75, 37500000, 'Camp de Mestalla', '#7C3AED', '#38BDF8', '#1D4ED8', 'Mid-table', 'Predicted to finish around 12th', 'Valencia', 'National', 0, 'Valencia', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '49,430 all-seater', 7, 6, 'Copa del Rey', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('esp-ll-villarreal', 'Spain', 'La Liga', 1, 'Villarreal', 'VIL', 82, 48000000, 'Estadio de la Cerámica', '#F97316', '#DC2626', '#FACC15', 'Continental Qualification', 'Predicted to finish around 5th', 'Villarreal', 'Continental', 0, 'Villarreal', 'med', 'med', 'Professional', 'Ambitious', 'Rich', '23,008 all-seater', 8, 7, 'Copa del Rey', 'Not listed', 'Gameplay profile values are estimates, not official club data.');

UPDATE tb_league
SET ucl = TRUE
WHERE id IN (
  'esp-ll-barcelona',
  'esp-ll-realmadrid',
  'esp-ll-villarreal',
  'esp-ll-atleticomadrid',
  'esp-ll-realbetis'
);

UPDATE tb_league
SET uel = TRUE
WHERE id IN (
  'esp-ll-realsociedad',
  'esp-ll-celtavigo'
);

UPDATE tb_league
SET uecl = TRUE
WHERE id IN (
  'esp-ll-getafe'
);
