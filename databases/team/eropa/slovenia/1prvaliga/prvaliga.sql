﻿-- Slovenia - Slovenian PrvaLiga
-- Source: https://en.wikipedia.org/wiki/2026%E2%80%9327_Slovenian_PrvaLiga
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
('slo-prv-aluminij', 'Slovenia', 'Slovenian PrvaLiga', 1, 'Aluminij', 'AAL', 62, 14000000, 'Not listed', '#DC2626', '#F8FAFC', '#7C3AED', 'Mid-table', 'Domestic league participant', 'Aluminij', 'National', 0, 'Aluminij', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Slovenian Football Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('slo-prv-bravo', 'Slovenia', 'Slovenian PrvaLiga', 1, 'Bravo', 'BBR', 62, 14000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Bravo', 'National', 0, 'Bravo', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Slovenian Football Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('slo-prv-brinjegrosuplje', 'Slovenia', 'Slovenian PrvaLiga', 1, 'Brinje Grosuplje', 'BGB', 62, 14000000, 'Not listed', '#C8102E', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Brinje Grosuplje', 'National', 0, 'Brinje Grosuplje', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Slovenian Football Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('slo-prv-celje', 'Slovenia', 'Slovenian PrvaLiga', 1, 'Celje', 'CCE', 75, 27000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Celje', 'National', 0, 'Celje', 'low', 'med', 'Professional', 'Ambitious', 'Secure', 'Not listed', 4, 3, 'Slovenian Football Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('slo-prv-koper', 'Slovenia', 'Slovenian PrvaLiga', 1, 'Koper', 'KKO', 62, 14000000, 'Not listed', '#C8102E', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Koper', 'National', 0, 'Koper', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Slovenian Football Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('slo-prv-maribor', 'Slovenia', 'Slovenian PrvaLiga', 1, 'Maribor', 'MMA', 62, 14000000, 'Not listed', '#111827', '#0F766E', '#15803D', 'Mid-table', 'Domestic league participant', 'Maribor', 'National', 0, 'Maribor', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Slovenian Football Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('slo-prv-mura', 'Slovenia', 'Slovenian PrvaLiga', 1, 'Mura', 'MMU', 62, 14000000, 'Not listed', '#111827', '#0F766E', '#15803D', 'Mid-table', 'Domestic league participant', 'Mura', 'National', 0, 'Mura', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Slovenian Football Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('slo-prv-nafta1903', 'Slovenia', 'Slovenian PrvaLiga', 1, 'Nafta 1903', 'N1N', 62, 14000000, 'Not listed', '#C8102E', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Nafta 1903', 'National', 0, 'Nafta 1903', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Slovenian Football Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('slo-prv-olimpijaljubljana', 'Slovenia', 'Slovenian PrvaLiga', 1, 'Olimpija Ljubljana', 'OLO', 62, 14000000, 'Not listed', '#F97316', '#38BDF8', '#C8102E', 'Mid-table', 'Domestic league participant', 'Olimpija Ljubljana', 'National', 0, 'Olimpija Ljubljana', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Slovenian Football Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('slo-prv-radomlje', 'Slovenia', 'Slovenian PrvaLiga', 1, 'Radomlje', 'RRA', 62, 14000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Radomlje', 'National', 0, 'Radomlje', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Slovenian Football Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.');

UPDATE tb_league
SET uel = TRUE
WHERE id IN (
  'slo-prv-celje'
);
