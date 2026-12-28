﻿-- Gibraltar - Gibraltar Football League
-- Source: https://en.wikipedia.org/wiki/2026%E2%80%9327_Gibraltar_Football_League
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
('gib-gfl-college1975', 'Gibraltar', 'Gibraltar Football League', 1, 'College 1975', 'C1C', 62, 14000000, 'Not listed', '#38BDF8', '#C8102E', '#F97316', 'Mid-table', 'Domestic league participant', 'College 1975', 'National', 0, 'College 1975', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Rock Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('gib-gfl-europa', 'Gibraltar', 'Gibraltar Football League', 1, 'Europa', 'EEU', 62, 14000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Europa', 'National', 0, 'Europa', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Rock Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('gib-gfl-europapoint', 'Gibraltar', 'Gibraltar Football League', 1, 'Europa Point', 'EPE', 62, 14000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Europa Point', 'National', 0, 'Europa Point', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Rock Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('gib-gfl-glacisunited', 'Gibraltar', 'Gibraltar Football League', 1, 'Glacis United', 'GUG', 62, 14000000, 'Not listed', '#F97316', '#38BDF8', '#C8102E', 'Mid-table', 'Domestic league participant', 'Glacis United', 'National', 0, 'Glacis United', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Rock Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('gib-gfl-hounddogs', 'Gibraltar', 'Gibraltar Football League', 1, 'Hound Dogs', 'HDH', 62, 14000000, 'Not listed', '#1D4ED8', '#FACC15', '#6B7280', 'Mid-table', 'Domestic league participant', 'Hound Dogs', 'National', 0, 'Hound Dogs', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Rock Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('gib-gfl-lincolnredimps', 'Gibraltar', 'Gibraltar Football League', 1, 'Lincoln Red Imps', 'LRI', 70, 22000000, 'Not listed', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'Lincoln Red Imps', 'National', 0, 'Lincoln Red Imps', 'low', 'med', 'Professional', 'Ambitious', 'Secure', 'Not listed', 4, 3, 'Rock Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('gib-gfl-lionsgibraltar', 'Gibraltar', 'Gibraltar Football League', 1, 'Lions Gibraltar', 'LGL', 62, 14000000, 'Not listed', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'Lions Gibraltar', 'National', 0, 'Lions Gibraltar', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Rock Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('gib-gfl-lynx', 'Gibraltar', 'Gibraltar Football League', 1, 'Lynx', 'LLY', 62, 14000000, 'Not listed', '#111827', '#0F766E', '#15803D', 'Mid-table', 'Domestic league participant', 'Lynx', 'National', 0, 'Lynx', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Rock Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('gib-gfl-fcmagpies', 'Gibraltar', 'Gibraltar Football League', 1, 'FC Magpies', 'FMF', 62, 14000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'FC Magpies', 'National', 0, 'FC Magpies', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Rock Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('gib-gfl-monscalpe', 'Gibraltar', 'Gibraltar Football League', 1, 'Mons Calpe', 'MCM', 62, 14000000, 'Not listed', '#15803D', '#111827', '#0F766E', 'Mid-table', 'Domestic league participant', 'Mons Calpe', 'National', 0, 'Mons Calpe', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Rock Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('gib-gfl-stjosephs', 'Gibraltar', 'Gibraltar Football League', 1, 'St Joseph''s', 'SJS', 62, 14000000, 'Not listed', '#1D4ED8', '#FACC15', '#6B7280', 'Mid-table', 'Domestic league participant', 'St Joseph''s', 'National', 0, 'St Joseph''s', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Rock Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.');

UPDATE tb_league
SET uecl = TRUE
WHERE id IN (
  'gib-gfl-lincolnredimps'
);
