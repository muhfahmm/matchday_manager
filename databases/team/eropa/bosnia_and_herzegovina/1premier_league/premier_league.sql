﻿-- Bosnia and Herzegovina - Premier League of Bosnia and Herzegovina
-- Source: https://en.wikipedia.org/wiki/2026%E2%80%9327_Premier_League_of_Bosnia_and_Herzegovina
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
('bih-pl-boracbanjaluka', 'Bosnia and Herzegovina', 'Premier League of Bosnia and Herzegovina', 1, 'Borac', 'BOR', 71, 23000000, 'Not listed', '#38BDF8', '#C8102E', '#F97316', 'Mid-table', 'Domestic league participant', 'Borac Banja Luka', 'National', 0, 'Borac', 'low', 'med', 'Professional', 'Ambitious', 'Secure', 'Not listed', 4, 3, 'Bosnian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('bih-pl-bsk', 'Bosnia and Herzegovina', 'Premier League of Bosnia and Herzegovina', 1, 'Banja Luka', 'BLU', 62, 14000000, 'Not listed', '#7C3AED', '#DC2626', '#F8FAFC', 'Mid-table', 'Domestic league participant', 'BSK', 'National', 0, 'Banja Luka', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Bosnian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('bih-pl-celik', 'Bosnia and Herzegovina', 'Premier League of Bosnia and Herzegovina', 1, 'Čelik', 'CČE', 62, 14000000, 'Not listed', '#DC2626', '#F8FAFC', '#7C3AED', 'Mid-table', 'Domestic league participant', 'Čelik', 'National', 0, 'Čelik', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Bosnian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('bih-pl-radnik', 'Bosnia and Herzegovina', 'Premier League of Bosnia and Herzegovina', 1, 'Radnik Bijeljina', 'RAB', 62, 14000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Radnik', 'National', 0, 'Radnik Bijeljina', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Bosnian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('bih-pl-sarajevo', 'Bosnia and Herzegovina', 'Premier League of Bosnia and Herzegovina', 1, 'Sarajevo', 'SSA', 62, 14000000, 'Not listed', '#1D4ED8', '#FACC15', '#6B7280', 'Mid-table', 'Domestic league participant', 'Sarajevo', 'National', 0, 'Sarajevo', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Bosnian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('bih-pl-sloga', 'Bosnia and Herzegovina', 'Premier League of Bosnia and Herzegovina', 1, 'Sloga Doboj', 'SLD', 62, 14000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Sloga', 'National', 0, 'Sloga Doboj', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Bosnian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('bih-pl-sirokibrijeg', 'Bosnia and Herzegovina', 'Premier League of Bosnia and Herzegovina', 1, 'Siroki Brijeg', 'SBR', 62, 14000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Široki Brijeg', 'National', 0, 'Siroki Brijeg', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Bosnian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('bih-pl-velez', 'Bosnia and Herzegovina', 'Premier League of Bosnia and Herzegovina', 1, 'Vele? Mostar', 'VEM', 62, 14000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Velež', 'National', 0, 'Vele? Mostar', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Bosnian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('bih-pl-zrinjski', 'Bosnia and Herzegovina', 'Premier League of Bosnia and Herzegovina', 1, 'Zrinjski Mostar', 'ZRM', 62, 14000000, 'Not listed', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'Zrinjski', 'National', 0, 'Zrinjski Mostar', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Bosnian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('bih-pl-zeljeznicar', 'Bosnia and Herzegovina', 'Premier League of Bosnia and Herzegovina', 1, 'Željezničar', 'ZŽE', 62, 14000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Željezničar', 'National', 0, 'Željezničar', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Bosnian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.');

UPDATE tb_league
SET uecl = TRUE
WHERE id IN (
  'bih-pl-boracbanjaluka'
);
