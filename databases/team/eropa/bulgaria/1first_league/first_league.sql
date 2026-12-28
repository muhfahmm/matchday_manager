﻿-- Bulgaria - Bulgarian First League
-- Source: https://en.wikipedia.org/wiki/2026%E2%80%9327_First_Professional_Football_League_(Bulgaria)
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
('bul-fpl-arda', 'Bulgaria', 'Bulgarian First League', 1, 'Arda', 'AAR', 62, 14000000, 'Not listed', '#7C3AED', '#DC2626', '#F8FAFC', 'Mid-table', 'Domestic league participant', 'Arda', 'National', 0, 'Arda', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Bulgarian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('bul-fpl-botevplovdiv', 'Bulgaria', 'Bulgarian First League', 1, 'Botev Plovdiv', 'BPB', 62, 14000000, 'Not listed', '#38BDF8', '#C8102E', '#F97316', 'Mid-table', 'Domestic league participant', 'Botev Plovdiv', 'National', 0, 'Botev Plovdiv', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Bulgarian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('bul-fpl-botevvratsa', 'Bulgaria', 'Bulgarian First League', 1, 'Botev Vratsa', 'BVB', 62, 14000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Botev Vratsa', 'National', 0, 'Botev Vratsa', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Bulgarian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('bul-fpl-chernomore', 'Bulgaria', 'Bulgarian First League', 1, 'Cherno More', 'CMC', 62, 14000000, 'Not listed', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'Cherno More', 'National', 0, 'Cherno More', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Bulgarian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('bul-fpl-cska1948', 'Bulgaria', 'Bulgarian First League', 1, 'CSKA 1948', 'C1C', 62, 14000000, 'Not listed', '#15803D', '#111827', '#0F766E', 'Mid-table', 'Domestic league participant', 'CSKA 1948', 'National', 0, 'CSKA 1948', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Bulgarian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('bul-fpl-cskasofia', 'Bulgaria', 'Bulgarian First League', 1, 'CSKA Sofia', 'CSC', 75, 27000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'CSKA Sofia', 'National', 0, 'CSKA Sofia', 'low', 'med', 'Professional', 'Ambitious', 'Secure', 'Not listed', 4, 3, 'Bulgarian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('bul-fpl-dunav', 'Bulgaria', 'Bulgarian First League', 1, 'Dunav Ruse', 'DUR', 62, 14000000, 'Not listed', '#38BDF8', '#C8102E', '#F97316', 'Mid-table', 'Domestic league participant', 'Dunav', 'National', 0, 'Dunav Ruse', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Bulgarian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('bul-fpl-levskisofia', 'Bulgaria', 'Bulgarian First League', 1, 'Levski Sofia', 'LSL', 73, 25000000, 'Not listed', '#38BDF8', '#C8102E', '#F97316', 'Mid-table', 'Domestic league participant', 'Levski Sofia', 'National', 0, 'Levski Sofia', 'low', 'med', 'Professional', 'Ambitious', 'Secure', 'Not listed', 4, 3, 'Bulgarian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('bul-fpl-lokomotivplovdiv', 'Bulgaria', 'Bulgarian First League', 1, 'Lokomotiv Plovdiv', 'LPL', 62, 14000000, 'Not listed', '#7C3AED', '#DC2626', '#F8FAFC', 'Mid-table', 'Domestic league participant', 'Lokomotiv Plovdiv', 'National', 0, 'Lokomotiv Plovdiv', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Bulgarian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('bul-fpl-lokomotivsofia', 'Bulgaria', 'Bulgarian First League', 1, 'FC Lokomotiv Sofia', 'FLS', 62, 14000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Lokomotiv Sofia', 'National', 0, 'FC Lokomotiv Sofia', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Bulgarian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('bul-fpl-ludogorets', 'Bulgaria', 'Bulgarian First League', 1, 'Ludogorets', 'LLU', 62, 14000000, 'Not listed', '#111827', '#0F766E', '#15803D', 'Mid-table', 'Domestic league participant', 'Ludogorets', 'National', 0, 'Ludogorets', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Bulgarian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('bul-fpl-septemvri', 'Bulgaria', 'Bulgarian First League', 1, 'PFC Septemvri Sofia', 'PSS', 62, 14000000, 'Not listed', '#DC2626', '#F8FAFC', '#7C3AED', 'Mid-table', 'Domestic league participant', 'Septemvri', 'National', 0, 'PFC Septemvri Sofia', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Bulgarian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('bul-fpl-slavia', 'Bulgaria', 'Bulgarian First League', 1, 'Slavia Sofia', 'SLS', 62, 14000000, 'Not listed', '#1D4ED8', '#FACC15', '#6B7280', 'Mid-table', 'Domestic league participant', 'Slavia', 'National', 0, 'Slavia Sofia', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Bulgarian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('bul-fpl-spartakvarna', 'Bulgaria', 'Bulgarian First League', 1, 'FC Spartak Varna', 'FSV', 62, 14000000, 'Not listed', '#15803D', '#111827', '#0F766E', 'Mid-table', 'Domestic league participant', 'Spartak Varna', 'National', 0, 'FC Spartak Varna', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Bulgarian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.');

UPDATE tb_league
SET uel = TRUE
WHERE id IN (
  'bul-fpl-levskisofia'
);

UPDATE tb_league
SET uecl = TRUE
WHERE id IN (
  'bul-fpl-cskasofia'
);
