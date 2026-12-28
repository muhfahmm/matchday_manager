﻿-- Switzerland - Swiss Super League
-- Source: https://en.wikipedia.org/wiki/2026%E2%80%9327_Swiss_Super_League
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
('sui-ssl-basel', 'Switzerland', 'Swiss Super League', 1, 'Basel', 'BBA', 62, 14000000, 'Not listed', '#F97316', '#38BDF8', '#C8102E', 'Mid-table', 'Domestic league participant', 'Basel', 'National', 0, 'Basel', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Swiss Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('sui-ssl-lausannesport', 'Switzerland', 'Swiss Super League', 1, 'Lausanne-Sport', 'LSL', 62, 14000000, 'Not listed', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'Lausanne-Sport', 'National', 0, 'Lausanne-Sport', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Swiss Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('sui-ssl-lugano', 'Switzerland', 'Swiss Super League', 1, 'Lugano', 'LLU', 74, 26000000, 'Not listed', '#0F766E', '#15803D', '#111827', 'Mid-table', 'Domestic league participant', 'Lugano', 'National', 0, 'Lugano', 'low', 'med', 'Professional', 'Ambitious', 'Secure', 'Not listed', 4, 3, 'Swiss Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('sui-ssl-luzern', 'Switzerland', 'Swiss Super League', 1, 'Luzern', 'LLU', 62, 14000000, 'Not listed', '#C8102E', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Luzern', 'National', 0, 'Luzern', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Swiss Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('sui-ssl-servette', 'Switzerland', 'Swiss Super League', 1, 'Servette', 'SSE', 62, 14000000, 'Not listed', '#38BDF8', '#C8102E', '#F97316', 'Mid-table', 'Domestic league participant', 'Servette', 'National', 0, 'Servette', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Swiss Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('sui-ssl-sion', 'Switzerland', 'Swiss Super League', 1, 'Sion', 'SSI', 62, 14000000, 'Not listed', '#DC2626', '#F8FAFC', '#7C3AED', 'Mid-table', 'Domestic league participant', 'Sion', 'National', 0, 'Sion', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Swiss Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('sui-ssl-stgallen', 'Switzerland', 'Swiss Super League', 1, 'St. Gallen', 'SGS', 62, 14000000, 'Not listed', '#0F766E', '#15803D', '#111827', 'Mid-table', 'Domestic league participant', 'St. Gallen', 'National', 0, 'St. Gallen', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Swiss Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('sui-ssl-thun', 'Switzerland', 'Swiss Super League', 1, 'Thun', 'TTH', 72, 24000000, 'Not listed', '#7C3AED', '#DC2626', '#F8FAFC', 'Mid-table', 'Domestic league participant', 'Thun', 'National', 0, 'Thun', 'low', 'med', 'Professional', 'Ambitious', 'Secure', 'Not listed', 4, 3, 'Swiss Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('sui-ssl-vaduz', 'Switzerland', 'Swiss Super League', 1, 'Vaduz', 'VVA', 62, 14000000, 'Not listed', '#1D4ED8', '#FACC15', '#6B7280', 'Mid-table', 'Domestic league participant', 'Vaduz', 'National', 0, 'Vaduz', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Swiss Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('sui-ssl-youngboys', 'Switzerland', 'Swiss Super League', 1, 'Young Boys', 'YBY', 62, 14000000, 'Not listed', '#7C3AED', '#DC2626', '#F8FAFC', 'Mid-table', 'Domestic league participant', 'Young Boys', 'National', 0, 'Young Boys', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Swiss Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('sui-ssl-zurich', 'Switzerland', 'Swiss Super League', 1, 'Zürich', 'ZZÜ', 62, 14000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Zürich', 'National', 0, 'Zürich', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Swiss Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('sui-ssl-grasshopper', 'Switzerland', 'Swiss Super League', 1, 'Grasshopper', 'GGR', 62, 14000000, 'Not listed', '#F97316', '#38BDF8', '#C8102E', 'Mid-table', 'Domestic league participant', 'Grasshopper', 'National', 0, 'Grasshopper', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Swiss Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.');

UPDATE tb_league
SET uecl = TRUE
WHERE id IN (
  'sui-ssl-lugano',
  'sui-ssl-thun'
);
