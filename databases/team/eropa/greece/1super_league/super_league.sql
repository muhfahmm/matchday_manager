-- Greece - Super League Greece
-- Participant set: 2026–27 Super League Greece
-- Source: https://en.wikipedia.org/wiki/2026%E2%80%9327_Super_League_Greece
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
('gre-gr-aekifisia', 'Greece', 'Super League Greece', 1, 'A.E. Kifisia F.C.', 'AEK', 68, 27000000, 'SL2', '#C8102E', '#15803D', '#F97316', 'Top half', 'Predicted to finish around 8th', 'A.E. Kifisia', 'Regional', 0, 'A.E. Kifisia F.C.', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '5,500 all-seater', 5, 4, 'Greek Football Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('gre-gr-aekathens', 'Greece', 'Super League Greece', 1, 'AEK Athens', 'AEK2', 81, 46500000, 'Agia Sophia Stadium', '#1D4ED8', '#F8FAFC', '#0F766E', 'Title Challengers', 'Predicted to finish around 2nd', 'AEK Athens', 'Continental', 0, 'AEK Athens', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '32,500 all-seater', 8, 7, 'Greek Football Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('gre-gr-aris', 'Greece', 'Super League Greece', 1, 'Aris', 'ARI', 70, 30000000, 'Kleanthis Vikelidis Stadium', '#FACC15', '#7C3AED', '#6B7280', 'Continental Qualification', 'Predicted to finish around 5th', 'Aris', 'National', 0, 'Aris', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '22,800 all-seater', 6, 5, 'Greek Football Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('gre-gr-asterastripolis', 'Greece', 'Super League Greece', 1, 'Asteras Tripolis', 'AST', 70, 30000000, 'Theodoros Kolokotronis Stadium', '#111827', '#F97316', '#38BDF8', 'Continental Qualification', 'Predicted to finish around 6th', 'Asteras Tripolis', 'National', 0, 'Asteras Tripolis', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '7,423 all-seater', 6, 5, 'Greek Football Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('gre-gr-atromitos', 'Greece', 'Super League Greece', 1, 'Atromitos', 'ATR', 68, 27000000, 'Peristeri Stadium', '#15803D', '#0F766E', '#DC2626', 'Top half', 'Predicted to finish around 9th', 'Atromitos', 'Regional', 0, 'Atromitos', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '9,050 all-seater', 5, 4, 'Greek Football Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('gre-gr-iraklis', 'Greece', 'Super League Greece', 1, 'Iraklis', 'IRA', 70, 30000000, 'Home ground not listed', '#F8FAFC', '#6B7280', '#C8102E', 'Top half', 'Predicted to finish around 7th', 'Thessaloniki', 'National', 0, 'Iraklis', 'med', 'med', 'Professional', 'Ambitious', 'Secure', 'Not listed', 6, 5, 'Greek Football Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('gre-gr-kalamata', 'Greece', 'Super League Greece', 1, 'Kalamata', 'KAL', 67, 25500000, 'Home ground not listed', '#7C3AED', '#38BDF8', '#1D4ED8', 'Avoid relegation', 'Predicted to finish around 12th', 'Kalamata', 'Regional', 0, 'Kalamata', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 5, 4, 'Greek Football Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('gre-gr-levadiakos', 'Greece', 'Super League Greece', 1, 'Levadiakos', 'LEV', 68, 27000000, 'Levadia Municipal Stadium', '#F97316', '#DC2626', '#FACC15', 'Top half', 'Predicted to finish around 10th', 'Levadiakos', 'Regional', 0, 'Levadiakos', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '5,915 all-seater', 5, 4, 'Greek Football Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('gre-gr-ofi', 'Greece', 'Super League Greece', 1, 'OFI', 'OFI', 68, 27000000, 'Pankritio Stadium', '#0F766E', '#C8102E', '#111827', 'Mid-table', 'Predicted to finish around 11th', 'OFI', 'Regional', 0, 'OFI', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '26,240 all-seater', 5, 4, 'Greek Football Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('gre-gr-olympiacos', 'Greece', 'Super League Greece', 1, 'Olympiakos', 'OLY', 82, 48000000, 'Karaiskakis Stadium', '#6B7280', '#1D4ED8', '#15803D', 'Title Challengers', 'Predicted to finish around 1st', 'Olympiacos', 'Continental', 0, 'Olympiakos', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '33,334 all-seater', 8, 7, 'Greek Football Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('gre-gr-panathinaikos', 'Greece', 'Super League Greece', 1, 'Panathinaikos', 'PAN', 81, 46500000, 'Leoforos Alexandras Stadium', '#38BDF8', '#FACC15', '#F8FAFC', 'Continental Qualification', 'Predicted to finish around 3rd', 'Panathinaikos', 'Continental', 0, 'Panathinaikos', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '16,003 all-seater', 8, 7, 'Greek Football Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('gre-gr-panetolikos', 'Greece', 'Super League Greece', 1, 'Panetolikos', 'PAN2', 67, 25500000, 'Panetolikos Stadium', '#DC2626', '#111827', '#7C3AED', 'Avoid relegation', 'Predicted to finish around 13th', 'Panetolikos', 'Regional', 0, 'Panetolikos', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '7,321 all-seater', 5, 4, 'Greek Football Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('gre-gr-paok', 'Greece', 'Super League Greece', 1, 'PAOK', 'PAO', 81, 46500000, 'Toumba Stadium', '#C8102E', '#15803D', '#F97316', 'Continental Qualification', 'Predicted to finish around 4th', 'PAOK', 'Continental', 0, 'PAOK', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '28,703 all-seater', 8, 7, 'Greek Football Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('gre-gr-volos', 'Greece', 'Super League Greece', 1, 'Volos NFC', 'VOL', 67, 25500000, 'Panthessaliko Stadium', '#1D4ED8', '#F8FAFC', '#0F766E', 'Avoid relegation', 'Predicted to finish around 14th', 'Volos', 'Regional', 0, 'Volos NFC', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '22,700 all-seater', 5, 4, 'Greek Football Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.');

UPDATE tb_league
SET ucl = TRUE
WHERE id IN (
  'gre-gr-aekathens'
);

UPDATE tb_league
SET uel = TRUE
WHERE id IN (
  'gre-gr-olympiacos',
  'gre-gr-ofi'
);

UPDATE tb_league
SET uecl = TRUE
WHERE id IN (
  'gre-gr-panathinaikos'
);
