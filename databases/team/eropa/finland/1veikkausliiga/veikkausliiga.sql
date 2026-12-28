﻿-- Finland - Veikkausliiga
-- Source: https://en.wikipedia.org/wiki/2026_Veikkausliiga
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
('fin-vl-acoulu', 'Finland', 'Veikkausliiga', 1, 'AC Oulu', 'AOA', 62, 14000000, 'Not listed', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'AC Oulu', 'National', 0, 'AC Oulu', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Finnish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('fin-vl-fcinter', 'Finland', 'Veikkausliiga', 1, 'FC Inter', 'FIF', 62, 14000000, 'Not listed', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'FC Inter', 'National', 0, 'FC Inter', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Finnish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('fin-vl-fclahti', 'Finland', 'Veikkausliiga', 1, 'FC Lahti', 'FLF', 62, 14000000, 'Not listed', '#1D4ED8', '#FACC15', '#6B7280', 'Mid-table', 'Domestic league participant', 'FC Lahti', 'National', 0, 'FC Lahti', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Finnish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('fin-vl-ffjaro', 'Finland', 'Veikkausliiga', 1, 'FF Jaro', 'FJF', 62, 14000000, 'Not listed', '#DC2626', '#F8FAFC', '#7C3AED', 'Mid-table', 'Domestic league participant', 'FF Jaro', 'National', 0, 'FF Jaro', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Finnish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('fin-vl-hjk', 'Finland', 'Veikkausliiga', 1, 'HJK', 'HHJ', 62, 14000000, 'Not listed', '#111827', '#0F766E', '#15803D', 'Mid-table', 'Domestic league participant', 'HJK', 'National', 0, 'HJK', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Finnish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('fin-vl-ifgnistan', 'Finland', 'Veikkausliiga', 1, 'IF Gnistan', 'IGI', 62, 14000000, 'Not listed', '#15803D', '#111827', '#0F766E', 'Mid-table', 'Domestic league participant', 'IF Gnistan', 'National', 0, 'IF Gnistan', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Finnish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('fin-vl-ifkmariehamn', 'Finland', 'Veikkausliiga', 1, 'IFK Mariehamn', 'IMI', 62, 14000000, 'Not listed', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'IFK Mariehamn', 'National', 0, 'IFK Mariehamn', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Finnish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('fin-vl-ilves', 'Finland', 'Veikkausliiga', 1, 'Ilves', 'IIL', 62, 14000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Ilves', 'National', 0, 'Ilves', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Finnish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('fin-vl-kups', 'Finland', 'Veikkausliiga', 1, 'KuPS', 'KKU', 70, 22000000, 'Not listed', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'KuPS', 'National', 0, 'KuPS', 'low', 'med', 'Professional', 'Ambitious', 'Secure', 'Not listed', 4, 3, 'Finnish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('fin-vl-sjk', 'Finland', 'Veikkausliiga', 1, 'SJK', 'SSJ', 62, 14000000, 'Not listed', '#C8102E', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'SJK', 'National', 0, 'SJK', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Finnish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('fin-vl-tps', 'Finland', 'Veikkausliiga', 1, 'TPS', 'TTP', 62, 14000000, 'Not listed', '#DC2626', '#F8FAFC', '#7C3AED', 'Mid-table', 'Domestic league participant', 'TPS', 'National', 0, 'TPS', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Finnish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('fin-vl-vps', 'Finland', 'Veikkausliiga', 1, 'VPS', 'VVP', 62, 14000000, 'Not listed', '#C8102E', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'VPS', 'National', 0, 'VPS', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Finnish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.');

UPDATE tb_league
SET uecl = TRUE
WHERE id IN (
  'fin-vl-kups'
);
