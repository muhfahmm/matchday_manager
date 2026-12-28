-- Ukraine - Ukrainian Premier League
-- Participant set: 2026–27 Ukrainian Premier League
-- Source: https://en.wikipedia.org/wiki/2026%E2%80%9327_Ukrainian_Premier_League
-- OVR, budgets, facilities, kits, founding year (0 = unavailable), and unspecified venue data are game estimates/defaults.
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
('ukr-upl-bukovynachernivtsi', 'Ukraine', 'Ukrainian Premier League', 1, 'Bukovyna Chernivtsi', 'BUK', 70, 30000000, 'Stadion Bukovyna', '#C8102E', '#15803D', '#F97316', 'Continental Qualification', 'Predicted to finish around 4th', 'Chernivtsi', 'National', 0, 'Bukovyna Chernivtsi', 'high', 'med', 'Professional', 'Ambitious', 'Secure', '12,076 all-seater', 6, 5, 'Ukrainian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ukr-upl-chornomoretsodesa', 'Ukraine', 'Ukrainian Premier League', 1, 'Chornomorets Odesa', 'CHO', 68, 27000000, 'Stadion Chornomorets', '#1D4ED8', '#F8FAFC', '#0F766E', 'Top half', 'Predicted to finish around 9th', 'Odesa', 'Regional', 0, 'Chornomorets Odesa', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '34,164 all-seater', 5, 4, 'Ukrainian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ukr-upl-dynamokyiv', 'Ukraine', 'Ukrainian Premier League', 1, 'Dynamo Kyiv', 'DYN', 80, 45000000, 'Stadion Dynamo imeni Lobanovskoho', '#FACC15', '#7C3AED', '#6B7280', 'Title Challengers', 'Predicted to finish around 1st', 'Kyiv', 'Continental', 0, 'Dynamo Kyiv', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '16,873 all-seater', 8, 7, 'Ukrainian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ukr-upl-epitsentrkamianetspod-04', 'Ukraine', 'Ukrainian Premier League', 1, 'Epitsentr Kamianets-Podilskyi', 'EPI', 68, 27000000, 'Stadion imeni Tonkocheyeva', '#111827', '#F97316', '#38BDF8', 'Top half', 'Predicted to finish around 10th', 'Kamianets-Podilskyi', 'Regional', 0, 'Epitsentr Kamianets-Podilskyi', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '2,587 all-seater', 5, 4, 'Ukrainian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ukr-upl-fckharkiv', 'Ukraine', 'Ukrainian Premier League', 1, 'FC Kharkiv', 'FCK', 70, 30000000, 'Arena Livyi Bereh', '#15803D', '#0F766E', '#DC2626', 'Continental Qualification', 'Predicted to finish around 5th', 'Zolocha community', 'National', 0, 'FC Kharkiv', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '4,700 all-seater', 6, 5, 'Ukrainian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ukr-upl-fckudrivka', 'Ukraine', 'Ukrainian Premier League', 1, 'FC Kudrivka', 'FCK2', 68, 27000000, 'Stadion Avanhard', '#F8FAFC', '#6B7280', '#C8102E', 'Mid-table', 'Predicted to finish around 11th', 'Rivne', 'Regional', 0, 'FC Kudrivka', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '7,122 all-seater', 5, 4, 'Ukrainian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ukr-upl-karpatylviv', 'Ukraine', 'Ukrainian Premier League', 1, 'Karpaty Lviv', 'KAR', 67, 25500000, 'Stadion Ukraina', '#7C3AED', '#38BDF8', '#1D4ED8', 'Avoid relegation', 'Predicted to finish around 14th', 'Lviv', 'Regional', 0, 'Karpaty Lviv', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '28,051 all-seater', 5, 4, 'Ukrainian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ukr-upl-koloskovalivka', 'Ukraine', 'Ukrainian Premier League', 1, 'Kolos Kovalivka', 'KOL', 69, 28500000, 'Stadion Kolos', '#F97316', '#DC2626', '#FACC15', 'Top half', 'Predicted to finish around 7th', 'Kovalivka', 'Regional', 0, 'Kolos Kovalivka', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '5,050 all-seater', 5, 4, 'Ukrainian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ukr-upl-kryvbaskryvyirih', 'Ukraine', 'Ukrainian Premier League', 1, 'Kryvbas Kryvyi Rih', 'KRY', 68, 27000000, 'Stadion Hirnyk', '#0F766E', '#C8102E', '#111827', 'Mid-table', 'Predicted to finish around 12th', 'Kryvyi Rih', 'Regional', 0, 'Kryvbas Kryvyi Rih', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '3,219 all-seater', 5, 4, 'Ukrainian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ukr-upl-livyiberehkyiv', 'Ukraine', 'Ukrainian Premier League', 1, 'Livyi Bereh Kyiv', 'LIV', 70, 30000000, 'Arena Livyi Bereh', '#6B7280', '#1D4ED8', '#15803D', 'Continental Qualification', 'Predicted to finish around 6th', 'Zolocha community', 'National', 0, 'Livyi Bereh Kyiv', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '4,700 all-seater', 6, 5, 'Ukrainian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ukr-upl-lnzcherkasy', 'Ukraine', 'Ukrainian Premier League', 1, 'LNZ Cherkasy', 'LNZ', 68, 27000000, 'Cherkasy Arena', '#38BDF8', '#FACC15', '#F8FAFC', 'Mid-table', 'Predicted to finish around 13th', 'Cherkasy', 'Regional', 0, 'LNZ Cherkasy', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '10,321 all-seater', 5, 4, 'Ukrainian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ukr-upl-obolonkyiv', 'Ukraine', 'Ukrainian Premier League', 1, 'Obolon Kyiv', 'OBO', 69, 28500000, 'Obolon Arena', '#DC2626', '#111827', '#7C3AED', 'Top half', 'Predicted to finish around 8th', 'Kyiv', 'Regional', 0, 'Obolon Kyiv', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '5,103 all-seater', 5, 4, 'Ukrainian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ukr-upl-polissyazhytomyr', 'Ukraine', 'Ukrainian Premier League', 1, 'Polissya Zhytomyr', 'POL', 74, 36000000, 'Tsentralnyi Stadion', '#C8102E', '#15803D', '#F97316', 'Continental Qualification', 'Predicted to finish around 3rd', 'Zhytomyr', 'National', 0, 'Polissya Zhytomyr', 'high', 'med', 'Professional', 'Ambitious', 'Secure', '5,928 all-seater', 6, 5, 'Ukrainian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ukr-upl-shakhtardonetsk', 'Ukraine', 'Ukrainian Premier League', 1, 'Shakhtar Donetsk', 'SHA', 80, 45000000, 'Arena Lviv', '#1D4ED8', '#F8FAFC', '#0F766E', 'Title Challengers', 'Predicted to finish around 2nd', 'Lviv', 'Continental', 0, 'Shakhtar Donetsk', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '34,725 all-seater', 8, 7, 'Ukrainian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ukr-upl-veresrivne', 'Ukraine', 'Ukrainian Premier League', 1, 'Veres Rivne', 'VER', 66, 24000000, 'Stadion Avanhard', '#FACC15', '#7C3AED', '#6B7280', 'Avoid relegation', 'Predicted to finish around 16th', 'Rivne', 'Regional', 0, 'Veres Rivne', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '7,122 all-seater', 5, 4, 'Ukrainian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ukr-upl-zoryaluhansk', 'Ukraine', 'Ukrainian Premier League', 1, 'Zorya Luhansk', 'ZOR', 67, 25500000, 'Stadion Dynamo imeni Lobanovskoho', '#111827', '#F97316', '#38BDF8', 'Avoid relegation', 'Predicted to finish around 15th', 'Kyiv', 'Regional', 0, 'Zorya Luhansk', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '16,873 all-seater', 5, 4, 'Ukrainian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.');

UPDATE tb_league
SET ucl = TRUE
WHERE id IN (
  'ukr-upl-shakhtardonetsk'
);
