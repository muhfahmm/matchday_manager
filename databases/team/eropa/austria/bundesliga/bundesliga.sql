-- Austria - Austrian Bundesliga
-- Participant set: 2026–27 Austrian Football Bundesliga
-- Source: https://en.wikipedia.org/wiki/2026%E2%80%9327_Austrian_Football_Bundesliga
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
('aut-ab-austrialustenau', 'Austria', 'Austrian Bundesliga', 1, 'Austria Lustenau', 'AUS', 64, 21000000, 'Sun Minimeal Arena', '#C8102E', '#15803D', '#F97316', 'Top half', 'Predicted to finish around 9th', 'Austria Lustenau', 'Regional', 0, 'Austria Lustenau', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '5,138 all-seater', 4, 3, 'Austrian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('aut-ab-austriawien', 'Austria', 'Austrian Bundesliga', 1, 'Austria Wien', 'AUS2', 68, 27000000, 'Generali Arena', '#1D4ED8', '#F8FAFC', '#0F766E', 'Continental Qualification', 'Predicted to finish around 4th', 'Austria Wien', 'Regional', 0, 'Austria Wien', 'high', 'med', 'Professional', 'Ambitious', 'Okay', '17,656 all-seater', 5, 4, 'Austrian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('aut-ab-grazerak', 'Austria', 'Austrian Bundesliga', 1, 'Grazer AK', 'GRA', 65, 22500000, 'Merkur-Arena', '#FACC15', '#7C3AED', '#6B7280', 'Top half', 'Predicted to finish around 8th', 'Grazer AK', 'Regional', 0, 'Grazer AK', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '16,364 all-seater', 5, 4, 'Austrian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('aut-ab-lask', 'Austria', 'Austrian Bundesliga', 1, 'LASK', 'LAS', 68, 27000000, 'Raiffeisen Arena', '#111827', '#F97316', '#38BDF8', 'Continental Qualification', 'Predicted to finish around 5th', 'LASK', 'Regional', 0, 'LASK', 'med', 'med', 'Professional', 'Ambitious', 'Okay', '19,080 all-seater', 5, 4, 'Austrian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('aut-ab-redbullsalzburg', 'Austria', 'Austrian Bundesliga', 1, 'Red Bull Salzburg', 'RED', 80, 45000000, 'Red Bull Arena', '#15803D', '#0F766E', '#DC2626', 'Title Challengers', 'Predicted to finish around 1st', 'Red Bull Salzburg', 'Continental', 0, 'Red Bull Salzburg', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '30,188 all-seater', 8, 7, 'Austrian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('aut-ab-rheindorfaltach', 'Austria', 'Austrian Bundesliga', 1, 'Rheindorf Altach', 'RHE', 64, 21000000, 'Stadion Schnabelholz', '#F8FAFC', '#6B7280', '#C8102E', 'Top half', 'Predicted to finish around 10th', 'Rheindorf Altach', 'Regional', 0, 'Rheindorf Altach', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '8,500 all-seater', 4, 3, 'Austrian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('aut-ab-skrapid', 'Austria', 'Austrian Bundesliga', 1, 'SK Rapid', 'SKR', 76, 39000000, 'Allianz Stadion (Vienna)', '#7C3AED', '#38BDF8', '#1D4ED8', 'Continental Qualification', 'Predicted to finish around 3rd', 'SK Rapid', 'National', 0, 'SK Rapid', 'high', 'med', 'Professional', 'Ambitious', 'Secure', '28,600 all-seater', 7, 6, 'Austrian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('aut-ab-sturmgraz', 'Austria', 'Austrian Bundesliga', 1, 'Sturm Graz', 'STU', 77, 40500000, 'Merkur-Arena', '#F97316', '#DC2626', '#FACC15', 'Title Challengers', 'Predicted to finish around 2nd', 'Sturm Graz', 'National', 0, 'Sturm Graz', 'high', 'med', 'Professional', 'Ambitious', 'Secure', '16,364 all-seater', 7, 6, 'Austrian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('aut-ab-svried', 'Austria', 'Austrian Bundesliga', 1, 'SV Ried', 'SVR', 68, 27000000, 'Keine Sorgen Arena', '#0F766E', '#C8102E', '#111827', 'Continental Qualification', 'Predicted to finish around 6th', 'SV Ried', 'Regional', 0, 'SV Ried', 'med', 'med', 'Professional', 'Ambitious', 'Okay', '7,680 all-seater', 5, 4, 'Austrian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('aut-ab-tsvhartberg', 'Austria', 'Austrian Bundesliga', 1, 'TSV Hartberg', 'TSV', 64, 21000000, 'Profertil Arena Hartberg', '#6B7280', '#1D4ED8', '#15803D', 'Avoid relegation', 'Predicted to finish around 11th', 'TSV Hartberg', 'Regional', 0, 'TSV Hartberg', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '5,024 all-seater', 4, 3, 'Austrian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('aut-ab-wolfsbergerac', 'Austria', 'Austrian Bundesliga', 1, 'Wolfsberger AC', 'WOL', 67, 25500000, 'Lavanttal-Arena', '#38BDF8', '#FACC15', '#F8FAFC', 'Top half', 'Predicted to finish around 7th', 'Wolfsberger AC', 'Regional', 0, 'Wolfsberger AC', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '7,300 all-seater', 5, 4, 'Austrian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('aut-ab-wsgtirol', 'Austria', 'Austrian Bundesliga', 1, 'WSG Tirol', 'WSG', 64, 21000000, 'Tivoli Stadion Tirol', '#DC2626', '#111827', '#7C3AED', 'Avoid relegation', 'Predicted to finish around 12th', 'WSG Tirol', 'Regional', 0, 'WSG Tirol', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '16,008 all-seater', 4, 3, 'Austrian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.');

UPDATE tb_league
SET ucl = TRUE
WHERE id IN (
  'aut-ab-lask'
);

UPDATE tb_league
SET uel = TRUE
WHERE id IN (
  'aut-ab-sturmgraz',
  'aut-ab-redbullsalzburg'
);
