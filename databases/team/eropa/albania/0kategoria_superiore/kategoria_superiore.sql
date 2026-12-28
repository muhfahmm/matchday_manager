﻿-- Albania - Kategoria Superiore
-- Source: https://en.wikipedia.org/wiki/2026%E2%80%9327_Kategoria_Superiore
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
('alb-ks-dinamocity', 'Albania', 'Kategoria Superiore', 1, 'KS Dinamo Tirana', 'DIN', 62, 14000000, 'Elbasan Arena', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Tirana', 'National', 0, 'KS Dinamo Tirana', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '12,800 all-seater', 4, 3, 'Albanian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('alb-ks-egnatia', 'Albania', 'Kategoria Superiore', 1, 'Egnatia', 'EGN', 69, 21000000, 'Egnatia Arena', '#38BDF8', '#C8102E', '#F97316', 'Mid-table', 'Domestic league participant', 'Rrogozhinë', 'National', 0, 'Egnatia', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '2,400 seats', 4, 3, 'Albanian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('alb-ks-elbasani', 'Albania', 'Kategoria Superiore', 1, 'AF Elbasani', 'ELB', 62, 14000000, 'Elbasan Arena', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Elbasan', 'National', 0, 'AF Elbasani', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '12,800 all-seater', 4, 3, 'Albanian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('alb-ks-laci', 'Albania', 'Kategoria Superiore', 1, 'Laçi', 'LAC', 62, 14000000, 'Laçi Stadium', '#111827', '#0F766E', '#15803D', 'Mid-table', 'Domestic league participant', 'Laç', 'National', 0, 'Laçi', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '2,271 seats', 4, 3, 'Albanian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('alb-ks-partizani', 'Albania', 'Kategoria Superiore', 1, 'Partizani', 'PAR', 62, 14000000, 'Partizani Complex', '#7C3AED', '#DC2626', '#F8FAFC', 'Mid-table', 'Domestic league participant', 'Tirana', 'National', 0, 'Partizani', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Albanian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('alb-ks-skenderbeu', 'Albania', 'Kategoria Superiore', 1, 'Skënderbeu Korçë', 'SKK', 62, 14000000, 'Skënderbeu Stadium', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'Korçë', 'National', 0, 'Skënderbeu Korçë', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '5,800 seats', 4, 3, 'Albanian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('alb-ks-teuta', 'Albania', 'Kategoria Superiore', 1, 'KS Teuta', 'TEU', 62, 14000000, 'Niko Dovana Stadium', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Durrës', 'National', 0, 'KS Teuta', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Around 13,000', 4, 3, 'Albanian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('alb-ks-tirana', 'Albania', 'Kategoria Superiore', 1, 'Tirana', 'TIR', 62, 14000000, 'Arena Kombëtare', '#0F766E', '#15803D', '#111827', 'Mid-table', 'Domestic league participant', 'Tirana', 'National', 0, 'Tirana', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '22,500 all-seater', 4, 3, 'Albanian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('alb-ks-vllaznia', 'Albania', 'Kategoria Superiore', 1, 'KS Vllaznia Shkoder', 'VLL', 62, 14000000, 'Loro Boriçi Stadium', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'Shkodër', 'National', 0, 'KS Vllaznia Shkoder', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '16,022 all-seater', 4, 3, 'Albanian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('alb-ks-vora', 'Albania', 'Kategoria Superiore', 1, 'Vora', 'VOR', 62, 14000000, 'Stadiumi Vora', '#F97316', '#38BDF8', '#C8102E', 'Mid-table', 'Domestic league participant', 'Vora', 'National', 0, 'Vora', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Albanian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.');

UPDATE tb_league
SET uecl = TRUE
WHERE id IN (
  'alb-ks-egnatia'
);
