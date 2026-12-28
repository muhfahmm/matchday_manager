-- Azerbaijan - Azerbaijan Premier League
-- Participant set: 2026–27 Azerbaijan Premier League
-- Source: https://en.wikipedia.org/wiki/2026%E2%80%9327_Azerbaijan_Premier_League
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
('aze-az-araznaxcivan', 'Azerbaijan', 'Azerbaijan Premier League', 1, 'Araz Naxçıvan', 'ARA', 60, 15000000, 'Dalga Arena', '#C8102E', '#15803D', '#F97316', 'Top half', 'Predicted to finish around 8th', 'Araz Naxçıvan', 'Regional', 0, 'Araz Naxçıvan', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '1,967 all-seater', 4, 3, 'Azerbaijan Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('aze-az-imishli', 'Azerbaijan', 'Azerbaijan Premier League', 1, 'Imishli', 'IMI', 63, 19500000, 'Heydar Aliyev Stadium', '#1D4ED8', '#F8FAFC', '#0F766E', 'Continental Qualification', 'Predicted to finish around 4th', 'Imishli', 'Regional', 0, 'Imishli', 'high', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Azerbaijan Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('aze-az-kapaz', 'Azerbaijan', 'Azerbaijan Premier League', 1, 'Kapaz', 'KAP', 62, 18000000, 'Ganja City Stadium', '#FACC15', '#7C3AED', '#6B7280', 'Continental Qualification', 'Predicted to finish around 5th', 'Kapaz', 'Regional', 0, 'Kapaz', 'med', 'med', 'Professional', 'Ambitious', 'Okay', '1,959 all-seater', 4, 3, 'Azerbaijan Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('aze-az-neftchi', 'Azerbaijan', 'Azerbaijan Premier League', 1, 'Neftchi', 'NEF', 70, 30000000, 'Neftchi Arena', '#111827', '#F97316', '#38BDF8', 'Continental Qualification', 'Predicted to finish around 3rd', 'Neftchi', 'National', 0, 'Neftchi', 'high', 'med', 'Professional', 'Ambitious', 'Secure', '1,937 all-seater', 6, 5, 'Azerbaijan Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('aze-az-qabala', 'Azerbaijan', 'Azerbaijan Premier League', 1, 'Qabala', 'QAB', 62, 18000000, 'Gabala City Stadium', '#15803D', '#0F766E', '#DC2626', 'Continental Qualification', 'Predicted to finish around 6th', 'Qabala', 'Regional', 0, 'Qabala', 'med', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Azerbaijan Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('aze-az-qarabag', 'Azerbaijan', 'Azerbaijan Premier League', 1, 'Qarabağ', 'QAR', 76, 39000000, 'Tofiq Bahramov Stadium', '#F8FAFC', '#6B7280', '#C8102E', 'Title Challengers', 'Predicted to finish around 1st', 'Qarabağ', 'National', 0, 'Qarabağ', 'high', 'med', 'Professional', 'Ambitious', 'Secure', '1,987 all-seater', 7, 6, 'Azerbaijan Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('aze-az-sabah', 'Azerbaijan', 'Azerbaijan Premier League', 1, 'Sabah', 'SAB', 72, 33000000, 'Bank Respublika Arena', '#7C3AED', '#38BDF8', '#1D4ED8', 'Title Challengers', 'Predicted to finish around 2nd', 'Sabah', 'National', 0, 'Sabah', 'high', 'med', 'Professional', 'Ambitious', 'Secure', 'Not listed', 6, 5, 'Azerbaijan Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('aze-az-shafa', 'Azerbaijan', 'Azerbaijan Premier League', 1, 'Shafa', 'SHA', 62, 18000000, 'Baku', '#F97316', '#DC2626', '#FACC15', 'Top half', 'Predicted to finish around 7th', 'Shafa', 'Regional', 0, 'Shafa', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '1,998 all-seater', 4, 3, 'Azerbaijan Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('aze-az-shamakhi', 'Azerbaijan', 'Azerbaijan Premier League', 1, 'Shamakhi', 'SHA2', 60, 15000000, 'Shamakhi City Stadium', '#0F766E', '#C8102E', '#111827', 'Top half', 'Predicted to finish around 9th', 'Shamakhi', 'Regional', 0, 'Shamakhi', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '1,997 all-seater', 4, 3, 'Azerbaijan Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('aze-az-sumgayit', 'Azerbaijan', 'Azerbaijan Premier League', 1, 'Sumgayit', 'SUM', 60, 15000000, 'Mehdi Huseynzade Stadium', '#6B7280', '#1D4ED8', '#15803D', 'Top half', 'Predicted to finish around 10th', 'Sumgayit', 'Regional', 0, 'Sumgayit', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Azerbaijan Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('aze-az-turantovuz', 'Azerbaijan', 'Azerbaijan Premier League', 1, 'Turan Tovuz', 'TUR', 60, 15000000, 'Tovuz City Stadium', '#38BDF8', '#FACC15', '#F8FAFC', 'Avoid relegation', 'Predicted to finish around 11th', 'Turan Tovuz', 'Regional', 0, 'Turan Tovuz', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Azerbaijan Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('aze-az-zira', 'Azerbaijan', 'Azerbaijan Premier League', 1, 'Zira', 'ZIR', 60, 15000000, 'Zira Sport Complex', '#DC2626', '#111827', '#7C3AED', 'Avoid relegation', 'Predicted to finish around 12th', 'Zira', 'Regional', 0, 'Zira', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Azerbaijan Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.');

UPDATE tb_league
SET ucl = TRUE
WHERE id IN (
  'aze-az-sabah'
);
