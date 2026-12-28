﻿-- Georgia - Erovnuli Liga
-- Source: https://en.wikipedia.org/wiki/2026_Erovnuli_Liga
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
('geo-el-dilagori', 'Georgia', 'Erovnuli Liga', 1, 'Dila', 'DIL', 62, 14000000, 'Not listed', '#0F766E', '#15803D', '#111827', 'Mid-table', 'Domestic league participant', 'Gori', 'National', 0, 'Dila', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Georgian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('geo-el-dinamobatumi', 'Georgia', 'Erovnuli Liga', 1, 'Dinamo Batumi', 'DBD', 62, 14000000, 'Not listed', '#1D4ED8', '#FACC15', '#6B7280', 'Mid-table', 'Domestic league participant', 'Dinamo Batumi', 'National', 0, 'Dinamo Batumi', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Georgian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('geo-el-dinamotbilisi', 'Georgia', 'Erovnuli Liga', 1, 'Dinamo Tbilisi', 'DTD', 62, 14000000, 'Not listed', '#15803D', '#111827', '#0F766E', 'Mid-table', 'Domestic league participant', 'Dinamo Tbilisi', 'National', 0, 'Dinamo Tbilisi', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Georgian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('geo-el-gagra', 'Georgia', 'Erovnuli Liga', 1, 'FC Gagra', 'FCG', 62, 14000000, 'Not listed', '#F97316', '#38BDF8', '#C8102E', 'Mid-table', 'Domestic league participant', 'Gagra', 'National', 0, 'FC Gagra', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Georgian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('geo-el-iberia1999', 'Georgia', 'Erovnuli Liga', 1, 'FC Saburtalo', 'FCS', 69, 21000000, 'Not listed', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'Tbilisi', 'National', 0, 'FC Saburtalo', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Georgian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('geo-el-meshakhte', 'Georgia', 'Erovnuli Liga', 1, 'Meshakhte Tkibuli', 'MES', 62, 14000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Meshakhte', 'National', 0, 'Meshakhte Tkibuli', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Georgian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('geo-el-rustavi', 'Georgia', 'Erovnuli Liga', 1, 'FC Metalurgi Rustavi', 'FCM', 62, 14000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Rustavi', 'National', 0, 'FC Metalurgi Rustavi', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Georgian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('geo-el-samguralitskaltubo', 'Georgia', 'Erovnuli Liga', 1, 'FC Samgurali Tskaltubo', 'FCS', 62, 14000000, 'Not listed', '#15803D', '#111827', '#0F766E', 'Mid-table', 'Domestic league participant', 'Samgurali Tskaltubo', 'National', 0, 'FC Samgurali Tskaltubo', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Georgian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('geo-el-spaeri', 'Georgia', 'Erovnuli Liga', 1, 'Spaeri', 'SSP', 62, 14000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Spaeri', 'National', 0, 'Spaeri', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Georgian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('geo-el-torpedokutaisi', 'Georgia', 'Erovnuli Liga', 1, 'Torpedo Kutaisi', 'TKT', 62, 14000000, 'Not listed', '#1D4ED8', '#FACC15', '#6B7280', 'Mid-table', 'Domestic league participant', 'Torpedo Kutaisi', 'National', 0, 'Torpedo Kutaisi', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Georgian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.');

UPDATE tb_league
SET uecl = TRUE
WHERE id IN (
  'geo-el-iberia1999'
);
