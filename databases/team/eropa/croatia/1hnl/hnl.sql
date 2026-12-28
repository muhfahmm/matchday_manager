﻿-- Croatia - Croatian Football League
-- Source: https://en.wikipedia.org/wiki/2026%E2%80%9327_Croatian_Football_League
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
('cro-hnl-dinamozagreb', 'Croatia', 'Croatian Football League', 1, 'Dinamo Zagreb', 'DZD', 80, 32000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Title Challengers', 'Domestic league participant', 'Dinamo Zagreb', 'National', 0, 'Dinamo Zagreb', 'low', 'med', 'Professional', 'Ambitious', 'Rich', 'Not listed', 4, 3, 'Croatian Football Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('cro-hnl-gorica', 'Croatia', 'Croatian Football League', 1, 'HNK Gorica', 'HNK', 62, 14000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Gorica', 'National', 0, 'HNK Gorica', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Croatian Football Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('cro-hnl-hajduksplit', 'Croatia', 'Croatian Football League', 1, 'Hajduk Split', 'HSH', 77, 29000000, 'Not listed', '#C8102E', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Hajduk Split', 'National', 0, 'Hajduk Split', 'low', 'med', 'Professional', 'Ambitious', 'Secure', 'Not listed', 4, 3, 'Croatian Football Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('cro-hnl-istra1961', 'Croatia', 'Croatian Football League', 1, 'Istra 1961', 'I1I', 62, 14000000, 'Not listed', '#C8102E', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Istra 1961', 'National', 0, 'Istra 1961', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Croatian Football Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('cro-hnl-lokomotiva', 'Croatia', 'Croatian Football League', 1, 'NK Lokomotiva', 'NKL', 62, 14000000, 'Not listed', '#1D4ED8', '#FACC15', '#6B7280', 'Mid-table', 'Domestic league participant', 'Zagreb', 'National', 0, 'NK Lokomotiva', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Croatian Football Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('cro-hnl-osijek', 'Croatia', 'Croatian Football League', 1, 'Osijek', 'OOS', 62, 14000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Osijek', 'National', 0, 'Osijek', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Croatian Football Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('cro-hnl-rijeka', 'Croatia', 'Croatian Football League', 1, 'Rijeka', 'RRI', 62, 14000000, 'Not listed', '#1D4ED8', '#FACC15', '#6B7280', 'Mid-table', 'Domestic league participant', 'Rijeka', 'National', 0, 'Rijeka', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Croatian Football Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('cro-hnl-rudes', 'Croatia', 'Croatian Football League', 1, 'Rudeš', 'RRU', 62, 14000000, 'Not listed', '#15803D', '#111827', '#0F766E', 'Mid-table', 'Domestic league participant', 'Rudeš', 'National', 0, 'Rudeš', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Croatian Football Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('cro-hnl-slavenbelupo', 'Croatia', 'Croatian Football League', 1, 'Slaven Koprivnica', 'SLA', 62, 14000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Koprivnica', 'National', 0, 'Slaven Koprivnica', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Croatian Football Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('cro-hnl-varazdin', 'Croatia', 'Croatian Football League', 1, 'Varaždin', 'VVA', 62, 14000000, 'Not listed', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'Varaždin', 'National', 0, 'Varaždin', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Croatian Football Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.');

UPDATE tb_league
SET uel = TRUE
WHERE id IN (
  'cro-hnl-dinamozagreb'
);

UPDATE tb_league
SET uecl = TRUE
WHERE id IN (
  'cro-hnl-hajduksplit'
);
