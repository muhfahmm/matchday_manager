﻿-- Serbia - Serbian SuperLiga
-- Source: https://en.wikipedia.org/wiki/2026%E2%80%9327_Serbian_SuperLiga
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
('srb-spl-redstarbelgrade', 'Serbia', 'Serbian SuperLiga', 1, 'Red Star', 'RED', 80, 32000000, 'Not listed', '#7C3AED', '#DC2626', '#F8FAFC', 'Title Challengers', 'Domestic league participant', 'Red Star Belgrade', 'National', 0, 'Red Star', 'low', 'med', 'Professional', 'Ambitious', 'Rich', 'Not listed', 4, 3, 'Serbian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('srb-spl-cukaricki', 'Serbia', 'Serbian SuperLiga', 1, 'Čukarički', 'CČU', 62, 14000000, 'Not listed', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'Čukarički', 'National', 0, 'Čukarički', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Serbian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('srb-spl-imt', 'Serbia', 'Serbian SuperLiga', 1, 'FK IMT', 'FKI', 62, 14000000, 'Not listed', '#38BDF8', '#C8102E', '#F97316', 'Mid-table', 'Domestic league participant', 'IMT', 'National', 0, 'FK IMT', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Serbian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('srb-spl-macva', 'Serbia', 'Serbian SuperLiga', 1, 'FK Mačva Šabac', 'FKM', 62, 14000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Mačva', 'National', 0, 'FK Mačva Šabac', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Serbian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('srb-spl-mladost', 'Serbia', 'Serbian SuperLiga', 1, 'Mladost Lučani', 'MLA', 62, 14000000, 'Not listed', '#F97316', '#38BDF8', '#C8102E', 'Mid-table', 'Domestic league participant', 'Mladost', 'National', 0, 'Mladost Lučani', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Serbian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('srb-spl-novipazar', 'Serbia', 'Serbian SuperLiga', 1, 'Novi Pazar', 'NPN', 62, 14000000, 'Not listed', '#DC2626', '#F8FAFC', '#7C3AED', 'Mid-table', 'Domestic league participant', 'Novi Pazar', 'National', 0, 'Novi Pazar', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Serbian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('srb-spl-ofkbeograd', 'Serbia', 'Serbian SuperLiga', 1, 'OFK Beograd', 'OBO', 62, 14000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'OFK Beograd', 'National', 0, 'OFK Beograd', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Serbian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('srb-spl-partizan', 'Serbia', 'Serbian SuperLiga', 1, 'Partizan', 'PPA', 62, 14000000, 'Not listed', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'Partizan', 'National', 0, 'Partizan', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Serbian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('srb-spl-radnicki1923', 'Serbia', 'Serbian SuperLiga', 1, 'Radnički 1923', 'R1R', 62, 14000000, 'Not listed', '#38BDF8', '#C8102E', '#F97316', 'Mid-table', 'Domestic league participant', 'Radnički 1923', 'National', 0, 'Radnički 1923', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Serbian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('srb-spl-radnickinis', 'Serbia', 'Serbian SuperLiga', 1, 'Radnički Niš', 'RNR', 62, 14000000, 'Not listed', '#C8102E', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Radnički Niš', 'National', 0, 'Radnički Niš', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Serbian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('srb-spl-radnik', 'Serbia', 'Serbian SuperLiga', 1, 'Radnik Surdulica', 'RAD', 62, 14000000, 'Not listed', '#0F766E', '#15803D', '#111827', 'Mid-table', 'Domestic league participant', 'Radnik', 'National', 0, 'Radnik Surdulica', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Serbian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('srb-spl-vojvodina', 'Serbia', 'Serbian SuperLiga', 1, 'Vojvodina', 'VVO', 62, 14000000, 'Not listed', '#38BDF8', '#C8102E', '#F97316', 'Mid-table', 'Domestic league participant', 'Vojvodina', 'National', 0, 'Vojvodina', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Serbian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('srb-spl-zemun', 'Serbia', 'Serbian SuperLiga', 1, 'Zemun', 'ZZE', 62, 14000000, 'Not listed', '#DC2626', '#F8FAFC', '#7C3AED', 'Mid-table', 'Domestic league participant', 'Zemun', 'National', 0, 'Zemun', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Serbian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('srb-spl-zeleznicar', 'Serbia', 'Serbian SuperLiga', 1, 'FK Železničar Pančevo', 'FKZ', 62, 14000000, 'Not listed', '#0F766E', '#15803D', '#111827', 'Mid-table', 'Domestic league participant', 'Železničar', 'National', 0, 'FK Železničar Pančevo', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Serbian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.');

UPDATE tb_league
SET uecl = TRUE
WHERE id IN (
  'srb-spl-redstarbelgrade'
);
