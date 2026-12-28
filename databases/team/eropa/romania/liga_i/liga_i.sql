﻿-- Romania - Liga I
-- Source: https://en.wikipedia.org/wiki/2026%E2%80%9327_Liga_I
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
('rou-l1-argespitesti', 'Romania', 'Liga I', 1, 'Argeș Pitești', 'APA', 62, 14000000, 'Not listed', '#C8102E', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Argeș Pitești', 'National', 0, 'Argeș Pitești', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Cupa României', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('rou-l1-botosani', 'Romania', 'Liga I', 1, 'Botoșani', 'BBO', 62, 14000000, 'Not listed', '#0F766E', '#15803D', '#111827', 'Mid-table', 'Domestic league participant', 'Botoșani', 'National', 0, 'Botoșani', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Cupa României', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('rou-l1-cfrcluj', 'Romania', 'Liga I', 1, 'CFR Cluj', 'CCC', 62, 14000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'CFR Cluj', 'National', 0, 'CFR Cluj', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Cupa României', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('rou-l1-corvinulhunedoara', 'Romania', 'Liga I', 1, 'Corvinul Hunedoara', 'CHC', 62, 14000000, 'Not listed', '#0F766E', '#15803D', '#111827', 'Mid-table', 'Domestic league participant', 'Corvinul Hunedoara', 'National', 0, 'Corvinul Hunedoara', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Cupa României', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('rou-l1-csikszeredamiercureaciuc', 'Romania', 'Liga I', 1, 'Csíkszereda Miercurea Ciuc', 'CMC', 62, 14000000, 'Not listed', '#1D4ED8', '#FACC15', '#6B7280', 'Mid-table', 'Domestic league participant', 'Csíkszereda Miercurea Ciuc', 'National', 0, 'Csíkszereda Miercurea Ciuc', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Cupa României', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('rou-l1-dinamobucuresti', 'Romania', 'Liga I', 1, 'Dinamo București', 'DBD', 62, 14000000, 'Not listed', '#F97316', '#38BDF8', '#C8102E', 'Mid-table', 'Domestic league participant', 'Dinamo București', 'National', 0, 'Dinamo București', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Cupa României', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('rou-l1-farulconstanta', 'Romania', 'Liga I', 1, 'Farul Constanța', 'FCF', 62, 14000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Farul Constanța', 'National', 0, 'Farul Constanța', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Cupa României', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('rou-l1-fcsb', 'Romania', 'Liga I', 1, 'FCSB', 'FFC', 62, 14000000, 'Not listed', '#111827', '#0F766E', '#15803D', 'Mid-table', 'Domestic league participant', 'FCSB', 'National', 0, 'FCSB', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Cupa României', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('rou-l1-otelulgalati', 'Romania', 'Liga I', 1, 'Oțelul Galați', 'OGO', 62, 14000000, 'Not listed', '#C8102E', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Oțelul Galați', 'National', 0, 'Oțelul Galați', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Cupa României', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('rou-l1-petrolulploiesti', 'Romania', 'Liga I', 1, 'Petrolul Ploiești', 'PPP', 62, 14000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Petrolul Ploiești', 'National', 0, 'Petrolul Ploiești', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Cupa României', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('rou-l1-rapidbucuresti', 'Romania', 'Liga I', 1, 'Rapid București', 'RBR', 62, 14000000, 'Not listed', '#7C3AED', '#DC2626', '#F8FAFC', 'Mid-table', 'Domestic league participant', 'Rapid București', 'National', 0, 'Rapid București', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Cupa României', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('rou-l1-sepsiosksfantugheorghe', 'Romania', 'Liga I', 1, 'Sepsi OSK Sfântu Gheorghe', 'SOSG', 62, 14000000, 'Not listed', '#38BDF8', '#C8102E', '#F97316', 'Mid-table', 'Domestic league participant', 'Sepsi OSK Sfântu Gheorghe', 'National', 0, 'Sepsi OSK Sfântu Gheorghe', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Cupa României', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('rou-l1-universitateacluj', 'Romania', 'Liga I', 1, 'Universitatea Cluj', 'UCU', 62, 14000000, 'Not listed', '#15803D', '#111827', '#0F766E', 'Mid-table', 'Domestic league participant', 'Universitatea Cluj', 'National', 0, 'Universitatea Cluj', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Cupa României', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('rou-l1-universitateacraiova', 'Romania', 'Liga I', 1, 'Universitatea Craiova', 'UCU', 74, 26000000, 'Not listed', '#7C3AED', '#DC2626', '#F8FAFC', 'Mid-table', 'Domestic league participant', 'Universitatea Craiova', 'National', 0, 'Universitatea Craiova', 'low', 'med', 'Professional', 'Ambitious', 'Secure', 'Not listed', 4, 3, 'Cupa României', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('rou-l1-utaarad', 'Romania', 'Liga I', 1, 'UTA Arad', 'UAU', 62, 14000000, 'Not listed', '#1D4ED8', '#FACC15', '#6B7280', 'Mid-table', 'Domestic league participant', 'UTA Arad', 'National', 0, 'UTA Arad', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Cupa României', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('rou-l1-voluntari', 'Romania', 'Liga I', 1, 'Voluntari', 'VVO', 62, 14000000, 'Not listed', '#15803D', '#111827', '#0F766E', 'Mid-table', 'Domestic league participant', 'Voluntari', 'National', 0, 'Voluntari', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Cupa României', 'Not listed', 'Estimated gameplay profile; official values unavailable.');

UPDATE tb_league
SET uecl = TRUE
WHERE id IN (
  'rou-l1-universitateacraiova'
);
