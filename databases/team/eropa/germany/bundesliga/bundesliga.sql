-- Germany - Bundesliga
-- Participant set: 2026–27 Bundesliga
-- Source: https://en.wikipedia.org/wiki/2026%E2%80%9327_Bundesliga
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
('ger-bl-1fckoln', 'Germany', 'Bundesliga', 1, '1. FC Köln', '1FC', 71, 31500000, 'RheinEnergieStadion', '#C8102E', '#15803D', '#F97316', 'Avoid relegation', 'Predicted to finish around 16th', '1. FC Köln', 'National', 0, '1. FC Köln', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '49,698 all-seater', 6, 5, 'DFB-Pokal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ger-bl-bayerleverkusen', 'Germany', 'Bundesliga', 1, 'Bayer Leverkusen', 'BAY', 85, 52500000, 'BayArena', '#1D4ED8', '#F8FAFC', '#0F766E', 'Continental Qualification', 'Predicted to finish around 3rd', 'Bayer Leverkusen', 'Continental', 0, 'Bayer Leverkusen', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '30,210 all-seater', 9, 8, 'DFB-Pokal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ger-bl-bayernmunich', 'Germany', 'Bundesliga', 1, 'Bayern Munich', 'BAY2', 90, 60000000, 'Allianz Arena', '#FACC15', '#7C3AED', '#6B7280', 'Title Challengers', 'Predicted to finish around 1st', 'Bayern Munich', 'Worldwide', 0, 'Bayern Munich', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '75,000 all-seater', 10, 9, 'DFB-Pokal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ger-bl-borussiadortmund', 'Germany', 'Bundesliga', 1, 'Borussia Dortmund', 'BOR', 86, 54000000, 'Signal Iduna Park', '#111827', '#F97316', '#38BDF8', 'Title Challengers', 'Predicted to finish around 2nd', 'Borussia Dortmund', 'Worldwide', 0, 'Borussia Dortmund', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '81,365 all-seater', 9, 8, 'DFB-Pokal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ger-bl-borussiamonchengladbach', 'Germany', 'Bundesliga', 1, 'Borussia Mönchengladbach', 'BOR2', 71, 31500000, 'Borussia-Park', '#15803D', '#0F766E', '#DC2626', 'Avoid relegation', 'Predicted to finish around 17th', 'Borussia Mönchengladbach', 'National', 0, 'Borussia Mönchengladbach', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '54,057 all-seater', 6, 5, 'DFB-Pokal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ger-bl-eintrachtfrankfurt', 'Germany', 'Bundesliga', 1, 'Eintracht Frankfurt', 'EIN', 80, 45000000, 'Deutsche Bank Park', '#F8FAFC', '#6B7280', '#C8102E', 'Continental Qualification', 'Predicted to finish around 6th', 'Eintracht Frankfurt', 'Continental', 0, 'Eintracht Frankfurt', 'med', 'med', 'Professional', 'Ambitious', 'Rich', '59,500 all-seater', 8, 7, 'DFB-Pokal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ger-bl-fcaugsburg', 'Germany', 'Bundesliga', 1, 'FC Augsburg', 'FCA', 72, 33000000, 'WWK Arena', '#7C3AED', '#38BDF8', '#1D4ED8', 'Mid-table', 'Predicted to finish around 13th', 'FC Augsburg', 'National', 0, 'FC Augsburg', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '30,660 all-seater', 6, 5, 'DFB-Pokal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ger-bl-hamburgersv', 'Germany', 'Bundesliga', 1, 'Hamburger SV', 'HAM', 72, 33000000, 'Volksparkstadion', '#F97316', '#DC2626', '#FACC15', 'Mid-table', 'Predicted to finish around 14th', 'Hamburger SV', 'National', 0, 'Hamburger SV', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '57,000 all-seater', 6, 5, 'DFB-Pokal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ger-bl-mainz05', 'Germany', 'Bundesliga', 1, 'Mainz 05', 'MAI', 75, 37500000, 'MEWA Arena', '#0F766E', '#C8102E', '#111827', 'Top half', 'Predicted to finish around 7th', 'Mainz 05', 'National', 0, 'Mainz 05', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '33,305 all-seater', 7, 6, 'DFB-Pokal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ger-bl-rbleipzig', 'Germany', 'Bundesliga', 1, 'RB Leipzig', 'RBL', 83, 49500000, 'Red Bull Arena', '#6B7280', '#1D4ED8', '#15803D', 'Continental Qualification', 'Predicted to finish around 4th', 'RB Leipzig', 'Continental', 0, 'RB Leipzig', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '47,800 all-seater', 8, 7, 'DFB-Pokal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ger-bl-scfreiburg', 'Germany', 'Bundesliga', 1, 'SC Freiburg', 'SCF', 75, 37500000, 'Europa-Park Stadion', '#38BDF8', '#FACC15', '#F8FAFC', 'Top half', 'Predicted to finish around 8th', 'SC Freiburg', 'National', 0, 'SC Freiburg', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '34,700 all-seater', 7, 6, 'DFB-Pokal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ger-bl-scpaderborn', 'Germany', 'Bundesliga', 1, 'SC Paderborn', 'SCP', 73, 34500000, 'Home Deluxe Arena', '#DC2626', '#111827', '#7C3AED', 'Top half', 'Predicted to finish around 9th', 'SC Paderborn', 'National', 0, 'SC Paderborn', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '15,000 all-seater', 6, 5, 'DFB-Pokal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ger-bl-schalke04', 'Germany', 'Bundesliga', 1, 'Schalke 04', 'SCH', 72, 33000000, 'Veltins-Arena', '#C8102E', '#15803D', '#F97316', 'Mid-table', 'Predicted to finish around 15th', 'Schalke 04', 'National', 0, 'Schalke 04', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '62,271 all-seater', 6, 5, 'DFB-Pokal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ger-bl-svelversberg', 'Germany', 'Bundesliga', 1, 'SV Elversberg', 'SVE', 73, 34500000, 'Waldstadion an der Kaiserlinde', '#1D4ED8', '#F8FAFC', '#0F766E', 'Top half', 'Predicted to finish around 10th', 'SV Elversberg', 'National', 0, 'SV Elversberg', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '10,000 all-seater', 6, 5, 'DFB-Pokal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ger-bl-tsghoffenheim', 'Germany', 'Bundesliga', 1, 'TSG Hoffenheim', 'TSG', 73, 34500000, 'PreZero Arena', '#FACC15', '#7C3AED', '#6B7280', 'Mid-table', 'Predicted to finish around 11th', 'TSG Hoffenheim', 'National', 0, 'TSG Hoffenheim', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '1,899 all-seater', 6, 5, 'DFB-Pokal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ger-bl-unionberlin', 'Germany', 'Bundesliga', 1, 'Union Berlin', 'UNI', 73, 34500000, 'Stadion An der Alten Försterei', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Predicted to finish around 12th', 'Union Berlin', 'National', 0, 'Union Berlin', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '22,012 all-seater', 6, 5, 'DFB-Pokal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ger-bl-vfbstuttgart', 'Germany', 'Bundesliga', 1, 'VfB Stuttgart', 'VFB', 81, 46500000, 'MHPArena', '#15803D', '#0F766E', '#DC2626', 'Continental Qualification', 'Predicted to finish around 5th', 'VfB Stuttgart', 'Continental', 0, 'VfB Stuttgart', 'med', 'med', 'Professional', 'Ambitious', 'Rich', '60,058 all-seater', 8, 7, 'DFB-Pokal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ger-bl-werderbremen', 'Germany', 'Bundesliga', 1, 'Werder Bremen', 'WER', 71, 31500000, 'Weserstadion', '#F8FAFC', '#6B7280', '#C8102E', 'Avoid relegation', 'Predicted to finish around 18th', 'Werder Bremen', 'National', 0, 'Werder Bremen', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '42,100 all-seater', 6, 5, 'DFB-Pokal', 'Not listed', 'Gameplay profile values are estimates, not official club data.');

UPDATE tb_league
SET ucl = TRUE
WHERE id IN (
  'ger-bl-bayernmunich',
  'ger-bl-borussiadortmund',
  'ger-bl-rbleipzig',
  'ger-bl-vfbstuttgart'
);

UPDATE tb_league
SET uel = TRUE
WHERE id IN (
  'ger-bl-tsghoffenheim',
  'ger-bl-bayerleverkusen'
);

UPDATE tb_league
SET uecl = TRUE
WHERE id IN (
  'ger-bl-scfreiburg'
);
