﻿-- Denmark - Danish Superliga
-- Source: https://en.wikipedia.org/wiki/2026%E2%80%9327_Danish_Superliga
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
('den-dsl-agf', 'Denmark', 'Danish Superliga', 1, 'AGF', 'AAG', 73, 25000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'AGF', 'National', 0, 'AGF', 'low', 'med', 'Professional', 'Ambitious', 'Secure', 'Not listed', 4, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('den-dsl-brondby', 'Denmark', 'Danish Superliga', 1, 'Brøndby', 'BBR', 62, 14000000, 'Not listed', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'Brøndby', 'National', 0, 'Brøndby', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('den-dsl-copenhagen', 'Denmark', 'Danish Superliga', 1, 'Copenhagen', 'CCO', 80, 32000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Title Challengers', 'Domestic league participant', 'Copenhagen', 'National', 0, 'Copenhagen', 'low', 'med', 'Professional', 'Ambitious', 'Rich', 'Not listed', 4, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('den-dsl-horsens', 'Denmark', 'Danish Superliga', 1, 'AC Horsens', 'ACH', 62, 14000000, 'Not listed', '#C8102E', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Horsens', 'National', 0, 'AC Horsens', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('den-dsl-lyngby', 'Denmark', 'Danish Superliga', 1, 'Lyngby BK', 'LYN', 62, 14000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Lyngby', 'National', 0, 'Lyngby BK', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('den-dsl-midtjylland', 'Denmark', 'Danish Superliga', 1, 'Midtjylland', 'MMI', 78, 30000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Midtjylland', 'National', 0, 'Midtjylland', 'low', 'med', 'Professional', 'Ambitious', 'Secure', 'Not listed', 4, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('den-dsl-nordsjaelland', 'Denmark', 'Danish Superliga', 1, 'Nordsjælland', 'NNO', 74, 26000000, 'Not listed', '#7C3AED', '#DC2626', '#F8FAFC', 'Mid-table', 'Domestic league participant', 'Nordsjælland', 'National', 0, 'Nordsjælland', 'low', 'med', 'Professional', 'Ambitious', 'Secure', 'Not listed', 4, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('den-dsl-ob', 'Denmark', 'Danish Superliga', 1, 'Odense BK', 'ODE', 62, 14000000, 'Not listed', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'OB', 'National', 0, 'Odense BK', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('den-dsl-randers', 'Denmark', 'Danish Superliga', 1, 'Randers FC', 'RAN', 62, 14000000, 'Not listed', '#7C3AED', '#DC2626', '#F8FAFC', 'Mid-table', 'Domestic league participant', 'Randers', 'National', 0, 'Randers FC', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('den-dsl-silkeborg', 'Denmark', 'Danish Superliga', 1, 'Silkeborg', 'SSI', 62, 14000000, 'Not listed', '#15803D', '#111827', '#0F766E', 'Mid-table', 'Domestic league participant', 'Silkeborg', 'National', 0, 'Silkeborg', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('den-dsl-sonderjyske', 'Denmark', 'Danish Superliga', 1, 'Sønderjyske', 'SSØ', 62, 14000000, 'Not listed', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'Sønderjyske', 'National', 0, 'Sønderjyske', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('den-dsl-viborg', 'Denmark', 'Danish Superliga', 1, 'Viborg', 'VVI', 62, 14000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Viborg', 'National', 0, 'Viborg', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.');

UPDATE tb_league
SET uecl = TRUE
WHERE id IN (
  'den-dsl-agf',
  'den-dsl-copenhagen',
  'den-dsl-midtjylland',
  'den-dsl-nordsjaelland'
);
