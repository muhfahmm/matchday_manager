﻿-- Armenia - Armenian Premier League
-- Source: https://en.wikipedia.org/wiki/2026%E2%80%9327_Armenian_Premier_League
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
('arm-apl-alashkert', 'Armenia', 'Armenian Premier League', 1, 'Alashkert', 'AAL', 62, 14000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Alashkert', 'National', 0, 'Alashkert', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Armenian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('arm-apl-araratyerevan', 'Armenia', 'Armenian Premier League', 1, 'FC Ararat Yerevan', 'ARY', 62, 14000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Ararat Yerevan', 'National', 0, 'FC Ararat Yerevan', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Armenian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('arm-apl-araratarmenia', 'Armenia', 'Armenian Premier League', 1, 'Ararat-Armenia', 'AAA', 68, 20000000, 'Not listed', '#C8102E', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Ararat-Armenia', 'National', 0, 'Ararat-Armenia', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Armenian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('arm-apl-bkma', 'Armenia', 'Armenian Premier League', 1, 'BKMA Yerevan', 'BKY', 62, 14000000, 'Not listed', '#C8102E', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'BKMA', 'National', 0, 'BKMA Yerevan', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Armenian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('arm-apl-gandzasar', 'Armenia', 'Armenian Premier League', 1, 'Gandzasar', 'GGA', 62, 14000000, 'Not listed', '#7C3AED', '#DC2626', '#F8FAFC', 'Mid-table', 'Domestic league participant', 'Gandzasar', 'National', 0, 'Gandzasar', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Armenian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('arm-apl-noah', 'Armenia', 'Armenian Premier League', 1, 'FC Noah', 'FNO', 62, 14000000, 'Not listed', '#F97316', '#38BDF8', '#C8102E', 'Mid-table', 'Domestic league participant', 'Noah', 'National', 0, 'FC Noah', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Armenian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('arm-apl-pyunik', 'Armenia', 'Armenian Premier League', 1, 'Pyunik', 'PPY', 62, 14000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Pyunik', 'National', 0, 'Pyunik', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Armenian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('arm-apl-sardarapat', 'Armenia', 'Armenian Premier League', 1, 'Sardarapat', 'SSA', 62, 14000000, 'Not listed', '#1D4ED8', '#FACC15', '#6B7280', 'Mid-table', 'Domestic league participant', 'Sardarapat', 'National', 0, 'Sardarapat', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Armenian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('arm-apl-shirak', 'Armenia', 'Armenian Premier League', 1, 'Shirak', 'SSH', 62, 14000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Shirak', 'National', 0, 'Shirak', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Armenian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('arm-apl-syunik', 'Armenia', 'Armenian Premier League', 1, 'FC Syunik', 'FSY', 62, 14000000, 'Not listed', '#15803D', '#111827', '#0F766E', 'Mid-table', 'Domestic league participant', 'Syunik', 'National', 0, 'FC Syunik', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Armenian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('arm-apl-urartu', 'Armenia', 'Armenian Premier League', 1, 'Urartu', 'UUR', 62, 14000000, 'Not listed', '#7C3AED', '#DC2626', '#F8FAFC', 'Mid-table', 'Domestic league participant', 'Urartu', 'National', 0, 'Urartu', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Armenian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('arm-apl-van', 'Armenia', 'Armenian Premier League', 1, 'FC Van', 'FVA', 62, 14000000, 'Not listed', '#DC2626', '#F8FAFC', '#7C3AED', 'Mid-table', 'Domestic league participant', 'Van', 'National', 0, 'FC Van', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Armenian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.');

UPDATE tb_league
SET uel = TRUE
WHERE id IN (
  'arm-apl-araratarmenia'
);
