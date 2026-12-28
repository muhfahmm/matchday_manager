﻿-- Andorra - Primera Divisió
-- Source: https://en.wikipedia.org/wiki/2026%E2%80%9327_Primera_Divisi%C3%B3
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
('and-pd-atleticclubdescaldes', 'Andorra', 'Primera Divisió', 1, 'Atlètic Club d''Escaldes', 'ACDE', 62, 14000000, 'Not listed', '#DC2626', '#F8FAFC', '#7C3AED', 'Mid-table', 'Domestic league participant', 'Atlètic Club d''Escaldes', 'National', 0, 'Atlètic Club d''Escaldes', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Copa Constitució', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('and-pd-casadeportugal', 'Andorra', 'Primera Divisió', 1, 'Casa de Portugal', 'CDP', 62, 14000000, 'Not listed', '#1D4ED8', '#FACC15', '#6B7280', 'Mid-table', 'Domestic league participant', 'Casa de Portugal', 'National', 0, 'Casa de Portugal', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Copa Constitució', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('and-pd-cecarroi', 'Andorra', 'Primera Divisió', 1, 'CE Carroi', 'CCC', 62, 14000000, 'Not listed', '#DC2626', '#F8FAFC', '#7C3AED', 'Mid-table', 'Domestic league participant', 'CE Carroi', 'National', 0, 'CE Carroi', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Copa Constitució', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('and-pd-esperanca', 'Andorra', 'Primera Divisió', 1, 'Esperança', 'EES', 62, 14000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Esperança', 'National', 0, 'Esperança', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Copa Constitució', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('and-pd-interclubdescaldes', 'Andorra', 'Primera Divisió', 1, 'Inter Club d''Escaldes', 'ICDE', 65, 17000000, 'Not listed', '#C8102E', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Inter Club d''Escaldes', 'National', 0, 'Inter Club d''Escaldes', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Copa Constitució', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('and-pd-ordino', 'Andorra', 'Primera Divisió', 1, 'Ordino', 'OOR', 62, 14000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Ordino', 'National', 0, 'Ordino', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Copa Constitució', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('and-pd-penyaencarnada', 'Andorra', 'Primera Divisió', 1, 'Penya Encarnada', 'PEP', 62, 14000000, 'Not listed', '#F97316', '#38BDF8', '#C8102E', 'Mid-table', 'Domestic league participant', 'Penya Encarnada', 'National', 0, 'Penya Encarnada', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Copa Constitució', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('and-pd-fcrangers', 'Andorra', 'Primera Divisió', 1, 'FC Rànger''s', 'FRS', 62, 14000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'FC Rànger''s', 'National', 0, 'FC Rànger''s', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Copa Constitució', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('and-pd-fcsantacoloma', 'Andorra', 'Primera Divisió', 1, 'FC Santa Coloma', 'FSC', 62, 14000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'FC Santa Coloma', 'National', 0, 'FC Santa Coloma', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Copa Constitució', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('and-pd-sportingclubdescaldes', 'Andorra', 'Primera Divisió', 1, 'Sporting Club d''Escaldes', 'SCDE', 62, 14000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Sporting Club d''Escaldes', 'National', 0, 'Sporting Club d''Escaldes', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Copa Constitució', 'Not listed', 'Estimated gameplay profile; official values unavailable.');

UPDATE tb_league
SET uecl = TRUE
WHERE id IN (
  'and-pd-interclubdescaldes'
);
