﻿-- Albania - Kategoria Superiore
-- Source: https://en.wikipedia.org/wiki/2026%E2%80%9327_Kategoria_Superiore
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
('alb-ks-dinamocity', 'Albania', 'Kategoria Superiore', 1, 'Dinamo City', 'DCD', 62, 14000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Dinamo City', 'National', 0, 'Dinamo City', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Albanian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('alb-ks-egnatia', 'Albania', 'Kategoria Superiore', 1, 'Egnatia', 'EEG', 69, 21000000, 'Not listed', '#38BDF8', '#C8102E', '#F97316', 'Mid-table', 'Domestic league participant', 'Egnatia', 'National', 0, 'Egnatia', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Albanian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('alb-ks-elbasani', 'Albania', 'Kategoria Superiore', 1, 'Elbasani', 'EEL', 62, 14000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Elbasani', 'National', 0, 'Elbasani', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Albanian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('alb-ks-laci', 'Albania', 'Kategoria Superiore', 1, 'Laçi', 'LLA', 62, 14000000, 'Not listed', '#111827', '#0F766E', '#15803D', 'Mid-table', 'Domestic league participant', 'Laçi', 'National', 0, 'Laçi', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Albanian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('alb-ks-partizani', 'Albania', 'Kategoria Superiore', 1, 'Partizani', 'PPA', 62, 14000000, 'Not listed', '#7C3AED', '#DC2626', '#F8FAFC', 'Mid-table', 'Domestic league participant', 'Partizani', 'National', 0, 'Partizani', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Albanian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('alb-ks-skenderbeu', 'Albania', 'Kategoria Superiore', 1, 'Skënderbeu', 'SSK', 62, 14000000, 'Not listed', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'Skënderbeu', 'National', 0, 'Skënderbeu', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Albanian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('alb-ks-teuta', 'Albania', 'Kategoria Superiore', 1, 'Teuta', 'TTE', 62, 14000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Teuta', 'National', 0, 'Teuta', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Albanian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('alb-ks-tirana', 'Albania', 'Kategoria Superiore', 1, 'Tirana', 'TTI', 62, 14000000, 'Not listed', '#0F766E', '#15803D', '#111827', 'Mid-table', 'Domestic league participant', 'Tirana', 'National', 0, 'Tirana', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Albanian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('alb-ks-vllaznia', 'Albania', 'Kategoria Superiore', 1, 'Vllaznia', 'VVL', 62, 14000000, 'Not listed', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'Vllaznia', 'National', 0, 'Vllaznia', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Albanian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('alb-ks-vora', 'Albania', 'Kategoria Superiore', 1, 'Vora', 'VVO', 62, 14000000, 'Not listed', '#F97316', '#38BDF8', '#C8102E', 'Mid-table', 'Domestic league participant', 'Vora', 'National', 0, 'Vora', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Albanian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.');

UPDATE tb_league
SET uecl = TRUE
WHERE id IN (
  'alb-ks-egnatia'
);
