﻿-- Cyprus - Cypriot First Division
-- Source: https://en.wikipedia.org/wiki/2026%E2%80%9327_Cypriot_First_Division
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
('cyp-cfd-aeklarnaca', 'Cyprus', 'Cypriot First Division', 1, 'AEK Larnaca', 'ALA', 62, 14000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'AEK Larnaca', 'National', 0, 'AEK Larnaca', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Cypriot Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('cyp-cfd-aellimassol', 'Cyprus', 'Cypriot First Division', 1, 'AEL Limassol', 'ALA', 62, 14000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'AEL Limassol', 'National', 0, 'AEL Limassol', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Cypriot Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('cyp-cfd-anorthosisfamagusta', 'Cyprus', 'Cypriot First Division', 1, 'Anorthosis Famagusta', 'AFA', 62, 14000000, 'Not listed', '#1D4ED8', '#FACC15', '#6B7280', 'Mid-table', 'Domestic league participant', 'Anorthosis Famagusta', 'National', 0, 'Anorthosis Famagusta', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Cypriot Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('cyp-cfd-apoel', 'Cyprus', 'Cypriot First Division', 1, 'APOEL', 'AAP', 62, 14000000, 'Not listed', '#38BDF8', '#C8102E', '#F97316', 'Mid-table', 'Domestic league participant', 'APOEL', 'National', 0, 'APOEL', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Cypriot Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('cyp-cfd-apollonlimassol', 'Cyprus', 'Cypriot First Division', 1, 'Apollon Limassol', 'ALA', 62, 14000000, 'Not listed', '#C8102E', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Apollon Limassol', 'National', 0, 'Apollon Limassol', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Cypriot Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('cyp-cfd-arislimassol', 'Cyprus', 'Cypriot First Division', 1, 'Aris Limassol', 'ALA', 62, 14000000, 'Not listed', '#F97316', '#38BDF8', '#C8102E', 'Mid-table', 'Domestic league participant', 'Aris Limassol', 'National', 0, 'Aris Limassol', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Cypriot Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('cyp-cfd-karmiotissa', 'Cyprus', 'Cypriot First Division', 1, 'Karmiotissa', 'KKA', 62, 14000000, 'Not listed', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'Karmiotissa', 'National', 0, 'Karmiotissa', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Cypriot Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('cyp-cfd-krasavaeny', 'Cyprus', 'Cypriot First Division', 1, 'Krasava E.N.Y.', 'KENY', 62, 14000000, 'Not listed', '#111827', '#0F766E', '#15803D', 'Mid-table', 'Domestic league participant', 'Krasava E.N.Y.', 'National', 0, 'Krasava E.N.Y.', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Cypriot Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('cyp-cfd-neasalamina', 'Cyprus', 'Cypriot First Division', 1, 'Nea Salamina', 'NSN', 62, 14000000, 'Not listed', '#15803D', '#111827', '#0F766E', 'Mid-table', 'Domestic league participant', 'Nea Salamina', 'National', 0, 'Nea Salamina', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Cypriot Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('cyp-cfd-olympiakosnicosia', 'Cyprus', 'Cypriot First Division', 1, 'Olympiakos Nicosia', 'ONO', 62, 14000000, 'Not listed', '#111827', '#0F766E', '#15803D', 'Mid-table', 'Domestic league participant', 'Olympiakos Nicosia', 'National', 0, 'Olympiakos Nicosia', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Cypriot Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('cyp-cfd-omonia29m', 'Cyprus', 'Cypriot First Division', 1, 'Omonia 29M', 'O2O', 62, 14000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Omonia 29M', 'National', 0, 'Omonia 29M', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Cypriot Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('cyp-cfd-omoniaaradippou', 'Cyprus', 'Cypriot First Division', 1, 'Omonia Aradippou', 'OAO', 62, 14000000, 'Not listed', '#C8102E', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Omonia Aradippou', 'National', 0, 'Omonia Aradippou', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Cypriot Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('cyp-cfd-omonianicosia', 'Cyprus', 'Cypriot First Division', 1, 'Omonia Nicosia', 'ONO', 74, 26000000, 'Not listed', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'Omonia Nicosia', 'National', 0, 'Omonia Nicosia', 'low', 'med', 'Professional', 'Ambitious', 'Secure', 'Not listed', 4, 3, 'Cypriot Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('cyp-cfd-pafosfc', 'Cyprus', 'Cypriot First Division', 1, 'Pafos FC', 'PFP', 76, 28000000, 'Not listed', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'Pafos FC', 'National', 0, 'Pafos FC', 'low', 'med', 'Professional', 'Ambitious', 'Secure', 'Not listed', 4, 3, 'Cypriot Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.');

UPDATE tb_league
SET uel = TRUE
WHERE id IN (
  'cyp-cfd-omonianicosia'
);

UPDATE tb_league
SET uecl = TRUE
WHERE id IN (
  'cyp-cfd-pafosfc'
);
