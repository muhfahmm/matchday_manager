-- Norway - Eliteserien
-- Participant set: 2026 Eliteserien
-- Source: https://en.wikipedia.org/wiki/2026_Eliteserien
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
('nor-el-aalesund', 'Norway', 'Eliteserien', 1, 'Aalesund', 'AAL', 66, 24000000, 'Color Line Stadion', '#C8102E', '#15803D', '#F97316', 'Mid-table', 'Predicted to finish around 11th', 'Ålesund', 'Regional', 0, 'Aalesund', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '10,778 all-seater', 5, 4, 'Norwegian Football Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('nor-el-bodoglimt', 'Norway', 'Eliteserien', 1, 'Bodø/Glimt', 'BOD', 79, 43500000, 'Aspmyra Stadion', '#1D4ED8', '#F8FAFC', '#0F766E', 'Title Challengers', 'Predicted to finish around 1st', 'Bodø', 'Continental', 0, 'Bodø/Glimt', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '8,200 all-seater', 7, 6, 'Norwegian Football Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('nor-el-brann', 'Norway', 'Eliteserien', 1, 'Brann', 'BRA', 75, 37500000, 'Brann Stadion', '#FACC15', '#7C3AED', '#6B7280', 'Title Challengers', 'Predicted to finish around 2nd', 'Bergen', 'National', 0, 'Brann', 'high', 'med', 'Professional', 'Ambitious', 'Secure', '17,500 all-seater', 7, 6, 'Norwegian Football Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('nor-el-fredrikstad', 'Norway', 'Eliteserien', 1, 'Fredrikstad FK', 'FRE', 67, 25500000, 'Fredrikstad Stadion', '#111827', '#F97316', '#38BDF8', 'Continental Qualification', 'Predicted to finish around 6th', 'Fredrikstad', 'Regional', 0, 'Fredrikstad FK', 'med', 'med', 'Professional', 'Ambitious', 'Okay', '12,560 all-seater', 5, 4, 'Norwegian Football Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('nor-el-hamkam', 'Norway', 'Eliteserien', 1, 'HamKam', 'HAM', 67, 25500000, 'Briskeby Stadion', '#15803D', '#0F766E', '#DC2626', 'Top half', 'Predicted to finish around 7th', 'Hamar', 'Regional', 0, 'HamKam', 'med', 'med', 'Professional', 'Ambitious', 'Okay', '8,068 all-seater', 5, 4, 'Norwegian Football Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('nor-el-kfum', 'Norway', 'Eliteserien', 1, 'KFUM-Kameratene', 'KFU', 65, 22500000, 'KFUM Arena', '#F8FAFC', '#6B7280', '#C8102E', 'Mid-table', 'Predicted to finish around 12th', 'Oslo', 'Regional', 0, 'KFUM-Kameratene', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '3,300 all-seater', 5, 4, 'Norwegian Football Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('nor-el-kristiansund', 'Norway', 'Eliteserien', 1, 'Kristiansund', 'KRI', 67, 25500000, 'Nordmøre Stadion', '#7C3AED', '#38BDF8', '#1D4ED8', 'Top half', 'Predicted to finish around 8th', 'Kristiansund', 'Regional', 0, 'Kristiansund', 'med', 'med', 'Professional', 'Ambitious', 'Okay', '4,364 all-seater', 5, 4, 'Norwegian Football Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('nor-el-lillestrom', 'Norway', 'Eliteserien', 1, 'Lillestrøm', 'LIL', 63, 19500000, 'Åråsen', '#F97316', '#DC2626', '#FACC15', 'Avoid relegation', 'Predicted to finish around 16th', 'Lillestrøm', 'Regional', 0, 'Lillestrøm', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '10,540 all-seater', 4, 3, 'Norwegian Football Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('nor-el-molde', 'Norway', 'Eliteserien', 1, 'Molde', 'MOL', 75, 37500000, 'Aker Stadion', '#0F766E', '#C8102E', '#111827', 'Continental Qualification', 'Predicted to finish around 3rd', 'Molde', 'National', 0, 'Molde', 'high', 'med', 'Professional', 'Ambitious', 'Secure', '11,249 all-seater', 7, 6, 'Norwegian Football Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('nor-el-rosenborg', 'Norway', 'Eliteserien', 1, 'Rosenborg', 'ROS', 75, 37500000, 'Lerkendal Stadion', '#6B7280', '#1D4ED8', '#15803D', 'Continental Qualification', 'Predicted to finish around 4th', 'Trondheim', 'National', 0, 'Rosenborg', 'high', 'med', 'Professional', 'Ambitious', 'Secure', '21,423 all-seater', 7, 6, 'Norwegian Football Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('nor-el-sandefjord', 'Norway', 'Eliteserien', 1, 'Sandefjord', 'SAN', 67, 25500000, 'Jotun Arena', '#38BDF8', '#FACC15', '#F8FAFC', 'Top half', 'Predicted to finish around 9th', 'Sandefjord', 'Regional', 0, 'Sandefjord', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '6,582 all-seater', 5, 4, 'Norwegian Football Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('nor-el-sarpsborg', 'Norway', 'Eliteserien', 1, 'Sarpsborg 08', 'SAR', 65, 22500000, 'Sarpsborg Stadion', '#DC2626', '#111827', '#7C3AED', 'Mid-table', 'Predicted to finish around 13th', 'Sarpsborg', 'Regional', 0, 'Sarpsborg 08', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '8,022 all-seater', 5, 4, 'Norwegian Football Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('nor-el-start', 'Norway', 'Eliteserien', 1, 'IK Start', 'IKS', 64, 21000000, 'Sparebanken Norge Arena Kristiansand', '#C8102E', '#15803D', '#F97316', 'Avoid relegation', 'Predicted to finish around 14th', 'Kristiansand', 'Regional', 0, 'IK Start', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '14,448 all-seater', 4, 3, 'Norwegian Football Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('nor-el-tromso', 'Norway', 'Eliteserien', 1, 'Tromsø', 'TRO', 64, 21000000, 'Romssa Arena', '#1D4ED8', '#F8FAFC', '#0F766E', 'Avoid relegation', 'Predicted to finish around 15th', 'Tromsø', 'Regional', 0, 'Tromsø', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '6,691 all-seater', 4, 3, 'Norwegian Football Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('nor-el-valerenga', 'Norway', 'Eliteserien', 1, 'Vålerenga', 'VAL', 67, 25500000, 'Intility Arena', '#FACC15', '#7C3AED', '#6B7280', 'Top half', 'Predicted to finish around 10th', 'Oslo', 'Regional', 0, 'Vålerenga', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '16,556 all-seater', 5, 4, 'Norwegian Football Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('nor-el-viking', 'Norway', 'Eliteserien', 1, 'Viking', 'VIK', 74, 36000000, 'Lyse Arena', '#111827', '#F97316', '#38BDF8', 'Continental Qualification', 'Predicted to finish around 5th', 'Stavanger', 'National', 0, 'Viking', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '15,900 all-seater', 6, 5, 'Norwegian Football Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.');

-- Additional continental entrants absent from the current league roster.
 official values unavailable.');

UPDATE tb_league
SET ucl = TRUE
WHERE id IN (
  'nor-el-viking',
  'nor-el-bodoglimt'
);

UPDATE tb_league
SET uel = TRUE
WHERE id IN (
  'nor-el-lillestrom'
);

UPDATE tb_league
SET uecl = TRUE
WHERE id IN (
  'nor-el-brann'
);
