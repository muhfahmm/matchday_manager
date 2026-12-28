﻿-- Lithuania - A Lyga
-- Source: https://en.wikipedia.org/wiki/2026_A_Lyga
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
('ltu-aly-banga', 'Lithuania', 'A Lyga', 1, 'Banga', 'BBA', 62, 14000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Banga', 'National', 0, 'Banga', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Lithuanian Football Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('ltu-aly-dziugas', 'Lithuania', 'A Lyga', 1, 'Džiugas', 'DDŽ', 62, 14000000, 'Not listed', '#DC2626', '#F8FAFC', '#7C3AED', 'Mid-table', 'Domestic league participant', 'Džiugas', 'National', 0, 'Džiugas', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Lithuanian Football Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('ltu-aly-hegelmann', 'Lithuania', 'A Lyga', 1, 'Hegelmann', 'HHE', 62, 14000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Hegelmann', 'National', 0, 'Hegelmann', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Lithuanian Football Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('ltu-aly-kaunozalgiris', 'Lithuania', 'A Lyga', 1, 'Kauno Žalgiris', 'KZK', 67, 19000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Kauno Žalgiris', 'National', 0, 'Kauno Žalgiris', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Lithuanian Football Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('ltu-aly-panevezys', 'Lithuania', 'A Lyga', 1, 'Panevėžys', 'PPA', 62, 14000000, 'Not listed', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'Panevėžys', 'National', 0, 'Panevėžys', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Lithuanian Football Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('ltu-aly-riteriai', 'Lithuania', 'A Lyga', 1, 'Riteriai', 'RRI', 62, 14000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Riteriai', 'National', 0, 'Riteriai', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Lithuanian Football Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('ltu-aly-siauliai', 'Lithuania', 'A Lyga', 1, 'Šiauliai', 'SŠI', 62, 14000000, 'Not listed', '#1D4ED8', '#FACC15', '#6B7280', 'Mid-table', 'Domestic league participant', 'Šiauliai', 'National', 0, 'Šiauliai', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Lithuanian Football Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('ltu-aly-suduva', 'Lithuania', 'A Lyga', 1, 'Sūduva', 'SSŪ', 62, 14000000, 'Not listed', '#38BDF8', '#C8102E', '#F97316', 'Mid-table', 'Domestic league participant', 'Sūduva', 'National', 0, 'Sūduva', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Lithuanian Football Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('ltu-aly-transinvest', 'Lithuania', 'A Lyga', 1, 'TransINVEST', 'TTR', 62, 14000000, 'Not listed', '#7C3AED', '#DC2626', '#F8FAFC', 'Mid-table', 'Domestic league participant', 'TransINVEST', 'National', 0, 'TransINVEST', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Lithuanian Football Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('ltu-aly-zalgiris', 'Lithuania', 'A Lyga', 1, 'Žalgiris', 'ZŽA', 62, 14000000, 'Not listed', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'Žalgiris', 'National', 0, 'Žalgiris', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Lithuanian Football Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.');

UPDATE tb_league
SET uecl = TRUE
WHERE id IN (
  'ltu-aly-kaunozalgiris'
);
