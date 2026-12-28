﻿-- Scotland - Scottish Premiership
-- Source: https://en.wikipedia.org/wiki/2026%E2%80%9327_Scottish_Premiership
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
('sco-sp-aberdeen', 'Scotland', 'Scottish Premiership', 1, 'Aberdeen', 'AAB', 62, 14000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Aberdeen', 'National', 0, 'Aberdeen', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Scottish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('sco-sp-celtic', 'Scotland', 'Scottish Premiership', 1, 'Celtic', 'CCE', 80, 32000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Title Challengers', 'Domestic league participant', 'Celtic', 'National', 0, 'Celtic', 'low', 'med', 'Professional', 'Ambitious', 'Rich', 'Not listed', 4, 3, 'Scottish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('sco-sp-dundee', 'Scotland', 'Scottish Premiership', 1, 'Dundee', 'DDU', 62, 14000000, 'Not listed', '#C8102E', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Dundee', 'National', 0, 'Dundee', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Scottish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('sco-sp-dundeeunited', 'Scotland', 'Scottish Premiership', 1, 'Dundee United', 'DUD', 62, 14000000, 'Not listed', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'Dundee United', 'National', 0, 'Dundee United', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Scottish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('sco-sp-falkirk', 'Scotland', 'Scottish Premiership', 1, 'Falkirk', 'FFA', 62, 14000000, 'Not listed', '#DC2626', '#F8FAFC', '#7C3AED', 'Mid-table', 'Domestic league participant', 'Falkirk', 'National', 0, 'Falkirk', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Scottish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('sco-sp-heartofmidlothian', 'Scotland', 'Scottish Premiership', 1, 'Heart of Midlothian', 'HOM', 76, 28000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Heart of Midlothian', 'National', 0, 'Heart of Midlothian', 'low', 'med', 'Professional', 'Ambitious', 'Secure', 'Not listed', 4, 3, 'Scottish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('sco-sp-hibernian', 'Scotland', 'Scottish Premiership', 1, 'Hibernian', 'HHI', 62, 14000000, 'Not listed', '#0F766E', '#15803D', '#111827', 'Mid-table', 'Domestic league participant', 'Hibernian', 'National', 0, 'Hibernian', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Scottish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('sco-sp-kilmarnock', 'Scotland', 'Scottish Premiership', 1, 'Kilmarnock', 'KKI', 62, 14000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Kilmarnock', 'National', 0, 'Kilmarnock', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Scottish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('sco-sp-motherwell', 'Scotland', 'Scottish Premiership', 1, 'Motherwell', 'MMO', 62, 14000000, 'Not listed', '#0F766E', '#15803D', '#111827', 'Mid-table', 'Domestic league participant', 'Motherwell', 'National', 0, 'Motherwell', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Scottish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('sco-sp-rangers', 'Scotland', 'Scottish Premiership', 1, 'Rangers', 'RRA', 62, 14000000, 'Not listed', '#7C3AED', '#DC2626', '#F8FAFC', 'Mid-table', 'Domestic league participant', 'Rangers', 'National', 0, 'Rangers', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Scottish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('sco-sp-stjohnstone', 'Scotland', 'Scottish Premiership', 1, 'St Johnstone', 'SJS', 62, 14000000, 'Not listed', '#0F766E', '#15803D', '#111827', 'Mid-table', 'Domestic league participant', 'St Johnstone', 'National', 0, 'St Johnstone', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Scottish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('sco-sp-stmirren', 'Scotland', 'Scottish Premiership', 1, 'St Mirren', 'SMS', 62, 14000000, 'Not listed', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'St Mirren', 'National', 0, 'St Mirren', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Scottish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.');

UPDATE tb_league
SET uel = TRUE
WHERE id IN (
  'sco-sp-celtic'
);

UPDATE tb_league
SET uecl = TRUE
WHERE id IN (
  'sco-sp-heartofmidlothian'
);
