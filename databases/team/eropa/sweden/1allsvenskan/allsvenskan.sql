﻿-- Sweden - Allsvenskan
-- Source: https://en.wikipedia.org/wiki/2026_Allsvenskan
-- Missing gameplay ratings and venue details are estimated or marked unavailable.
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
('swe-all-aik', 'Sweden', 'Allsvenskan', 1, 'AIK', 'AAI', 62, 14000000, 'Not listed', '#0F766E', '#15803D', '#111827', 'Mid-table', 'Domestic league participant', 'AIK', 'National', 0, 'AIK', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Svenska Cupen', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('swe-all-bkhacken', 'Sweden', 'Allsvenskan', 1, 'BK Häcken', 'BHB', 62, 14000000, 'Not listed', '#DC2626', '#F8FAFC', '#7C3AED', 'Mid-table', 'Domestic league participant', 'BK Häcken', 'National', 0, 'BK Häcken', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Svenska Cupen', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('swe-all-degerforsif', 'Sweden', 'Allsvenskan', 1, 'Degerfors IF', 'DID', 62, 14000000, 'Not listed', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'Degerfors IF', 'National', 0, 'Degerfors IF', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Svenska Cupen', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('swe-all-djurgardensif', 'Sweden', 'Allsvenskan', 1, 'Djurgårdens IF', 'DID', 62, 14000000, 'Not listed', '#38BDF8', '#C8102E', '#F97316', 'Mid-table', 'Domestic league participant', 'Djurgårdens IF', 'National', 0, 'Djurgårdens IF', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Svenska Cupen', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('swe-all-gais', 'Sweden', 'Allsvenskan', 1, 'GAIS', 'GGA', 62, 14000000, 'Not listed', '#F97316', '#38BDF8', '#C8102E', 'Mid-table', 'Domestic league participant', 'GAIS', 'National', 0, 'GAIS', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Svenska Cupen', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('swe-all-halmstadsbk', 'Sweden', 'Allsvenskan', 1, 'Halmstads BK', 'HBH', 62, 14000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Halmstads BK', 'National', 0, 'Halmstads BK', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Svenska Cupen', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('swe-all-hammarbyif', 'Sweden', 'Allsvenskan', 1, 'Hammarby IF', 'HIH', 62, 14000000, 'Not listed', '#F97316', '#38BDF8', '#C8102E', 'Mid-table', 'Domestic league participant', 'Hammarby IF', 'National', 0, 'Hammarby IF', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Svenska Cupen', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('swe-all-ifbrommapojkarna', 'Sweden', 'Allsvenskan', 1, 'IF Brommapojkarna', 'IBI', 62, 14000000, 'Not listed', '#F97316', '#38BDF8', '#C8102E', 'Mid-table', 'Domestic league participant', 'IF Brommapojkarna', 'National', 0, 'IF Brommapojkarna', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Svenska Cupen', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('swe-all-ifelfsborg', 'Sweden', 'Allsvenskan', 1, 'IF Elfsborg', 'IEI', 62, 14000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'IF Elfsborg', 'National', 0, 'IF Elfsborg', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Svenska Cupen', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('swe-all-ifkgoteborg', 'Sweden', 'Allsvenskan', 1, 'IFK Göteborg', 'IGI', 62, 14000000, 'Not listed', '#0F766E', '#15803D', '#111827', 'Mid-table', 'Domestic league participant', 'IFK Göteborg', 'National', 0, 'IFK Göteborg', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Svenska Cupen', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('swe-all-iksirius', 'Sweden', 'Allsvenskan', 1, 'IK Sirius', 'ISI', 62, 14000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'IK Sirius', 'National', 0, 'IK Sirius', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Svenska Cupen', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('swe-all-kalmarff', 'Sweden', 'Allsvenskan', 1, 'Kalmar FF', 'KFK', 62, 14000000, 'Not listed', '#F97316', '#38BDF8', '#C8102E', 'Mid-table', 'Domestic league participant', 'Kalmar FF', 'National', 0, 'Kalmar FF', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Svenska Cupen', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('swe-all-malmoff', 'Sweden', 'Allsvenskan', 1, 'Malmö FF', 'MFM', 62, 14000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Malmö FF', 'National', 0, 'Malmö FF', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Svenska Cupen', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('swe-all-mjallbyaif', 'Sweden', 'Allsvenskan', 1, 'Mjällby AIF', 'MAM', 72, 24000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Mjällby AIF', 'National', 0, 'Mjällby AIF', 'low', 'med', 'Professional', 'Ambitious', 'Secure', 'Not listed', 4, 3, 'Svenska Cupen', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('swe-all-orgryteis', 'Sweden', 'Allsvenskan', 1, 'Örgryte IS', 'OIÖ', 62, 14000000, 'Not listed', '#DC2626', '#F8FAFC', '#7C3AED', 'Mid-table', 'Domestic league participant', 'Örgryte IS', 'National', 0, 'Örgryte IS', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Svenska Cupen', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('swe-all-vasterassk', 'Sweden', 'Allsvenskan', 1, 'Västerås SK', 'VSV', 62, 14000000, 'Not listed', '#F97316', '#38BDF8', '#C8102E', 'Mid-table', 'Domestic league participant', 'Västerås SK', 'National', 0, 'Västerås SK', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Svenska Cupen', 'Not listed', 'Estimated gameplay profile; official values unavailable.');

UPDATE tb_league
SET uecl = TRUE
WHERE id IN (
  'swe-all-mjallbyaif'
);
