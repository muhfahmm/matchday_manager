﻿-- Poland - Ekstraklasa
-- Source: https://en.wikipedia.org/wiki/2026%E2%80%9327_Ekstraklasa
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
('pol-ek-cracovia', 'Poland', 'Ekstraklasa', 1, 'Cracovia', 'CCR', 62, 14000000, 'Not listed', '#DC2626', '#F8FAFC', '#7C3AED', 'Mid-table', 'Domestic league participant', 'Cracovia', 'National', 0, 'Cracovia', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Polish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('pol-ek-gkskatowice', 'Poland', 'Ekstraklasa', 1, 'GKS Katowice', 'GKG', 62, 14000000, 'Not listed', '#1D4ED8', '#FACC15', '#6B7280', 'Mid-table', 'Domestic league participant', 'GKS Katowice', 'National', 0, 'GKS Katowice', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Polish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('pol-ek-gornikzabrze', 'Poland', 'Ekstraklasa', 1, 'Górnik Zabrze', 'GZG', 62, 14000000, 'Not listed', '#0F766E', '#15803D', '#111827', 'Mid-table', 'Domestic league participant', 'Górnik Zabrze', 'National', 0, 'Górnik Zabrze', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Polish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('pol-ek-jagielloniabialystok', 'Poland', 'Ekstraklasa', 1, 'Jagiellonia Białystok', 'JBJ', 76, 28000000, 'Not listed', '#0F766E', '#15803D', '#111827', 'Mid-table', 'Domestic league participant', 'Jagiellonia Białystok', 'National', 0, 'Jagiellonia Białystok', 'low', 'med', 'Professional', 'Ambitious', 'Secure', 'Not listed', 4, 3, 'Polish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('pol-ek-koronakielce', 'Poland', 'Ekstraklasa', 1, 'Korona Kielce', 'KKK', 62, 14000000, 'Not listed', '#7C3AED', '#DC2626', '#F8FAFC', 'Mid-table', 'Domestic league participant', 'Korona Kielce', 'National', 0, 'Korona Kielce', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Polish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('pol-ek-lechpoznan', 'Poland', 'Ekstraklasa', 1, 'Lech Poznań', 'LPL', 78, 30000000, 'Not listed', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'Lech Poznań', 'National', 0, 'Lech Poznań', 'low', 'med', 'Professional', 'Ambitious', 'Secure', 'Not listed', 4, 3, 'Polish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('pol-ek-legiawarsaw', 'Poland', 'Ekstraklasa', 1, 'Legia Warsaw', 'LWL', 62, 14000000, 'Not listed', '#7C3AED', '#DC2626', '#F8FAFC', 'Mid-table', 'Domestic league participant', 'Legia Warsaw', 'National', 0, 'Legia Warsaw', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Polish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('pol-ek-motorlublin', 'Poland', 'Ekstraklasa', 1, 'Motor Lublin', 'MLM', 62, 14000000, 'Not listed', '#1D4ED8', '#FACC15', '#6B7280', 'Mid-table', 'Domestic league participant', 'Motor Lublin', 'National', 0, 'Motor Lublin', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Polish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('pol-ek-piastgliwice', 'Poland', 'Ekstraklasa', 1, 'Piast Gliwice', 'PGP', 62, 14000000, 'Not listed', '#38BDF8', '#C8102E', '#F97316', 'Mid-table', 'Domestic league participant', 'Piast Gliwice', 'National', 0, 'Piast Gliwice', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Polish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('pol-ek-pogonszczecin', 'Poland', 'Ekstraklasa', 1, 'Pogoń Szczecin', 'PSP', 62, 14000000, 'Not listed', '#DC2626', '#F8FAFC', '#7C3AED', 'Mid-table', 'Domestic league participant', 'Pogoń Szczecin', 'National', 0, 'Pogoń Szczecin', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Polish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('pol-ek-radomiakradom', 'Poland', 'Ekstraklasa', 1, 'Radomiak Radom', 'RRR', 62, 14000000, 'Not listed', '#C8102E', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Radomiak Radom', 'National', 0, 'Radomiak Radom', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Polish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('pol-ek-rakowczestochowa', 'Poland', 'Ekstraklasa', 1, 'Raków Częstochowa', 'RCR', 62, 14000000, 'Not listed', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'Raków Częstochowa', 'National', 0, 'Raków Częstochowa', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Polish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('pol-ek-slaskwroclaw', 'Poland', 'Ekstraklasa', 1, 'Śląsk Wrocław', 'SWŚ', 62, 14000000, 'Not listed', '#0F766E', '#15803D', '#111827', 'Mid-table', 'Domestic league participant', 'Śląsk Wrocław', 'National', 0, 'Śląsk Wrocław', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Polish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('pol-ek-widzewlodz', 'Poland', 'Ekstraklasa', 1, 'Widzew Łódź', 'WLW', 62, 14000000, 'Not listed', '#F97316', '#38BDF8', '#C8102E', 'Mid-table', 'Domestic league participant', 'Widzew Łódź', 'National', 0, 'Widzew Łódź', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Polish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('pol-ek-wieczystakrakow', 'Poland', 'Ekstraklasa', 1, 'Wieczysta Kraków', 'WKW', 62, 14000000, 'Not listed', '#1D4ED8', '#FACC15', '#6B7280', 'Mid-table', 'Domestic league participant', 'Wieczysta Kraków', 'National', 0, 'Wieczysta Kraków', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Polish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('pol-ek-wislakrakow', 'Poland', 'Ekstraklasa', 1, 'Wisła Kraków', 'WKW', 62, 14000000, 'Not listed', '#38BDF8', '#C8102E', '#F97316', 'Mid-table', 'Domestic league participant', 'Wisła Kraków', 'National', 0, 'Wisła Kraków', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Polish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('pol-ek-wislaplock', 'Poland', 'Ekstraklasa', 1, 'Wisła Płock', 'WPW', 62, 14000000, 'Not listed', '#7C3AED', '#DC2626', '#F8FAFC', 'Mid-table', 'Domestic league participant', 'Wisła Płock', 'National', 0, 'Wisła Płock', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Polish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('pol-ek-zaglebielubin', 'Poland', 'Ekstraklasa', 1, 'Zagłębie Lubin', 'ZLZ', 62, 14000000, 'Not listed', '#F97316', '#38BDF8', '#C8102E', 'Mid-table', 'Domestic league participant', 'Zagłębie Lubin', 'National', 0, 'Zagłębie Lubin', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Polish Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.');

UPDATE tb_league
SET uel = TRUE
WHERE id IN (
  'pol-ek-jagielloniabialystok',
  'pol-ek-lechpoznan'
);
