﻿-- Kazakhstan - Kazakhstan Premier League
-- Source: https://en.wikipedia.org/wiki/2026_Kazakhstan_Premier_League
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
('kaz-kpl-aktobe', 'Kazakhstan', 'Kazakhstan Premier League', 1, 'Aktobe', 'AAK', 62, 14000000, 'Not listed', '#38BDF8', '#C8102E', '#F97316', 'Mid-table', 'Domestic league participant', 'Aktobe', 'National', 0, 'Aktobe', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Kazakhstan Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('kaz-kpl-altayoskemen', 'Kazakhstan', 'Kazakhstan Premier League', 1, 'Altay', 'ALT', 62, 14000000, 'Not listed', '#15803D', '#111827', '#0F766E', 'Mid-table', 'Domestic league participant', 'Altay Oskemen', 'National', 0, 'Altay', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Kazakhstan Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('kaz-kpl-astana', 'Kazakhstan', 'Kazakhstan Premier League', 1, 'Astana', 'AAS', 62, 14000000, 'Not listed', '#38BDF8', '#C8102E', '#F97316', 'Mid-table', 'Domestic league participant', 'Astana', 'National', 0, 'Astana', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Kazakhstan Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('kaz-kpl-atyrau', 'Kazakhstan', 'Kazakhstan Premier League', 1, 'FC Atyrau', 'FCA', 62, 14000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Atyrau', 'National', 0, 'FC Atyrau', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Kazakhstan Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('kaz-kpl-elimai', 'Kazakhstan', 'Kazakhstan Premier League', 1, 'Yelimay', 'YEL', 62, 14000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Elimai', 'National', 0, 'Yelimay', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Kazakhstan Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('kaz-kpl-irtysh', 'Kazakhstan', 'Kazakhstan Premier League', 1, 'Irtysh', 'IIR', 62, 14000000, 'Not listed', '#DC2626', '#F8FAFC', '#7C3AED', 'Mid-table', 'Domestic league participant', 'Irtysh', 'National', 0, 'Irtysh', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Kazakhstan Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('kaz-kpl-kairat', 'Kazakhstan', 'Kazakhstan Premier League', 1, 'Kairat', 'KKA', 75, 27000000, 'Not listed', '#111827', '#0F766E', '#15803D', 'Mid-table', 'Domestic league participant', 'Kairat', 'National', 0, 'Kairat', 'low', 'med', 'Professional', 'Ambitious', 'Secure', 'Not listed', 4, 3, 'Kazakhstan Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('kaz-kpl-kaisar', 'Kazakhstan', 'Kazakhstan Premier League', 1, 'Kaisar', 'KKA', 62, 14000000, 'Not listed', '#DC2626', '#F8FAFC', '#7C3AED', 'Mid-table', 'Domestic league participant', 'Kaisar', 'National', 0, 'Kaisar', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Kazakhstan Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('kaz-kpl-kaspiy', 'Kazakhstan', 'Kazakhstan Premier League', 1, 'FK Kaspi Aktau', 'FKK', 62, 14000000, 'Not listed', '#DC2626', '#F8FAFC', '#7C3AED', 'Mid-table', 'Domestic league participant', 'Kaspiy', 'National', 0, 'FK Kaspi Aktau', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Kazakhstan Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('kaz-kpl-kyzylzhar', 'Kazakhstan', 'Kazakhstan Premier League', 1, 'FC Kyzyl-Zhar SK', 'FCK', 62, 14000000, 'Not listed', '#111827', '#0F766E', '#15803D', 'Mid-table', 'Domestic league participant', 'Kyzylzhar', 'National', 0, 'FC Kyzyl-Zhar SK', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Kazakhstan Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('kaz-kpl-okzhetpes', 'Kazakhstan', 'Kazakhstan Premier League', 1, 'FC Okzhetpes', 'FCO', 62, 14000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Okzhetpes', 'National', 0, 'FC Okzhetpes', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Kazakhstan Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('kaz-kpl-ordabasy', 'Kazakhstan', 'Kazakhstan Premier League', 1, 'Ordabasy', 'OOR', 62, 14000000, 'Not listed', '#DC2626', '#F8FAFC', '#7C3AED', 'Mid-table', 'Domestic league participant', 'Ordabasy', 'National', 0, 'Ordabasy', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Kazakhstan Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('kaz-kpl-tobol', 'Kazakhstan', 'Kazakhstan Premier League', 1, 'Tobol', 'TTO', 62, 14000000, 'Not listed', '#7C3AED', '#DC2626', '#F8FAFC', 'Mid-table', 'Domestic league participant', 'Tobol', 'National', 0, 'Tobol', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Kazakhstan Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('kaz-kpl-ulytau', 'Kazakhstan', 'Kazakhstan Premier League', 1, 'Ulytau', 'UUL', 62, 14000000, 'Not listed', '#111827', '#0F766E', '#15803D', 'Mid-table', 'Domestic league participant', 'Ulytau', 'National', 0, 'Ulytau', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Kazakhstan Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('kaz-kpl-zhetysu', 'Kazakhstan', 'Kazakhstan Premier League', 1, 'FC Zhetysu Taldykorgan', 'FCZ', 62, 14000000, 'Not listed', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'Zhetysu', 'National', 0, 'FC Zhetysu Taldykorgan', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Kazakhstan Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.');

-- Kazakhstan - Kazakhstan Premier League (replacement participant)
INSERT IGNORE INTO tb_league
  (id, country, league, tier, club_name, shortname, ovr, transfer_budget, stadium_name, kit_home_style, kit_away_style, kit_third_style, board_expectation, prediction, based_city, reputation_label, founded, nickname, board_culture, supporter_culture, club_status, owner_status, finances, stadium_capacity, training_facilities, youth_facilities, cup_competitions, notable_rivals, transfer_policy)
VALUES
('kaz-kpl-astana1964', 'Kazakhstan', 'Kazakhstan Premier League', 1, 'Astana-1964', 'AST', 62, 14000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Astana', 'Regional', 0, 'Astana-1964', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Kazakhstan Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.');

UPDATE tb_league
SET uecl = TRUE
WHERE id IN (
  'kaz-kpl-kairat'
);
