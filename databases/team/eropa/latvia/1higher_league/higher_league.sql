﻿-- Latvia - Latvian Higher League
-- Source: https://en.wikipedia.org/wiki/2026_Latvian_Higher_League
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
('lat-lh-auda', 'Latvia', 'Latvian Higher League', 1, 'Auda', 'AAU', 62, 14000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Auda', 'National', 0, 'Auda', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Latvian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('lat-lh-daugavpils', 'Latvia', 'Latvian Higher League', 1, 'BFC Daugavpils', 'BFC', 62, 14000000, 'Not listed', '#7C3AED', '#DC2626', '#F8FAFC', 'Mid-table', 'Domestic league participant', 'Daugavpils', 'National', 0, 'BFC Daugavpils', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Latvian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('lat-lh-grobina', 'Latvia', 'Latvian Higher League', 1, 'Grobiņa', 'GGR', 62, 14000000, 'Not listed', '#15803D', '#111827', '#0F766E', 'Mid-table', 'Domestic league participant', 'Grobiņa', 'National', 0, 'Grobiņa', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Latvian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('lat-lh-fsjelgava', 'Latvia', 'Latvian Higher League', 1, 'FS Jelgava', 'FJF', 62, 14000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'FS Jelgava', 'National', 0, 'FS Jelgava', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Latvian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('lat-lh-liepaja', 'Latvia', 'Latvian Higher League', 1, 'Liepāja', 'LLI', 62, 14000000, 'Not listed', '#111827', '#0F766E', '#15803D', 'Mid-table', 'Domestic league participant', 'Liepāja', 'National', 0, 'Liepāja', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Latvian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('lat-lh-ogreunited', 'Latvia', 'Latvian Higher League', 1, 'Ogre United', 'OUO', 62, 14000000, 'Not listed', '#F97316', '#38BDF8', '#C8102E', 'Mid-table', 'Domestic league participant', 'Ogre United', 'National', 0, 'Ogre United', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Latvian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('lat-lh-rfs', 'Latvia', 'Latvian Higher League', 1, 'Rīgas FS', 'RIG', 62, 14000000, 'Not listed', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'RFS', 'National', 0, 'Rīgas FS', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Latvian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('lat-lh-rigafc', 'Latvia', 'Latvian Higher League', 1, 'Riga FC', 'RFR', 70, 22000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Riga FC', 'National', 0, 'Riga FC', 'low', 'med', 'Professional', 'Ambitious', 'Secure', 'Not listed', 4, 3, 'Latvian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('lat-lh-supernova', 'Latvia', 'Latvian Higher League', 1, 'Super Nova', 'SNS', 62, 14000000, 'Not listed', '#0F766E', '#15803D', '#111827', 'Mid-table', 'Domestic league participant', 'Super Nova', 'National', 0, 'Super Nova', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Latvian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('lat-lh-tukums2000', 'Latvia', 'Latvian Higher League', 1, 'FK Tukums 2000', 'FKT', 62, 14000000, 'Not listed', '#7C3AED', '#DC2626', '#F8FAFC', 'Mid-table', 'Domestic league participant', 'Tukums 2000', 'National', 0, 'FK Tukums 2000', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Latvian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.');

UPDATE tb_league
SET uecl = TRUE
WHERE id IN (
  'lat-lh-rigafc'
);
