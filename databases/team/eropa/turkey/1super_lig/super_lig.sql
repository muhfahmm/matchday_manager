-- Turkey - Süper Lig
-- Participant set: 2026–27 Süper Lig
-- Source: https://en.wikipedia.org/wiki/2026%E2%80%9327_S%C3%BCper_Lig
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
('tur-sl-alanyaspor', 'Turkey', 'Süper Lig', 1, 'Alanyaspor', 'ALA', 67, 25500000, 'Alanya Oba Stadium', '#C8102E', '#15803D', '#F97316', 'Avoid relegation', 'Predicted to finish around 16th', 'Alanyaspor', 'Regional', 0, 'Alanyaspor', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '9,789 all-seater', 5, 4, 'Turkish Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('tur-sl-amed', 'Turkey', 'Süper Lig', 1, 'Amed SK', 'AME', 67, 25500000, 'Diyarbakır Stadium', '#1D4ED8', '#F8FAFC', '#0F766E', 'Avoid relegation', 'Predicted to finish around 17th', 'Amed', 'Regional', 0, 'Amed SK', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '30,480 all-seater', 5, 4, 'Turkish Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('tur-sl-basaksehir', 'Turkey', 'Süper Lig', 1, 'Istanbul BB', 'IST', 70, 30000000, 'Başakşehir Fatih Terim Stadium', '#FACC15', '#7C3AED', '#6B7280', 'Continental Qualification', 'Predicted to finish around 6th', 'Başakşehir', 'National', 0, 'Istanbul BB', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '17,067 all-seater', 6, 5, 'Turkish Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('tur-sl-besiktas', 'Turkey', 'Süper Lig', 1, 'Beşiktaş', 'BES', 71, 31500000, 'Tüpraş Stadium', '#111827', '#F97316', '#38BDF8', 'Continental Qualification', 'Predicted to finish around 3rd', 'Beşiktaş', 'National', 0, 'Beşiktaş', 'high', 'med', 'Professional', 'Ambitious', 'Secure', '42,684 all-seater', 6, 5, 'Turkish Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('tur-sl-corum', 'Turkey', 'Süper Lig', 1, 'Çorum', 'COR', 67, 25500000, 'Çorum City Stadium', '#15803D', '#0F766E', '#DC2626', 'Avoid relegation', 'Predicted to finish around 18th', 'Çorum', 'Regional', 0, 'Çorum', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '13,119 all-seater', 5, 4, 'Turkish Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('tur-sl-erzurumspor', 'Turkey', 'Süper Lig', 1, 'Erzurumspor', 'ERZ', 71, 31500000, 'Kazım Karabekir Stadium', '#F8FAFC', '#6B7280', '#C8102E', 'Continental Qualification', 'Predicted to finish around 4th', 'Erzurumspor', 'National', 0, 'Erzurumspor', 'high', 'med', 'Professional', 'Ambitious', 'Secure', '20,347 all-seater', 6, 5, 'Turkish Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('tur-sl-eyupspor', 'Turkey', 'Süper Lig', 1, 'Eyüpspor', 'EYU', 68, 27000000, 'Esenyurt Necmi Kadıoğlu Stadium', '#7C3AED', '#38BDF8', '#1D4ED8', 'Mid-table', 'Predicted to finish around 13th', 'Eyüpspor', 'Regional', 0, 'Eyüpspor', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '4,274 all-seater', 5, 4, 'Turkish Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('tur-sl-fenerbahce', 'Turkey', 'Süper Lig', 1, 'Fenerbahçe', 'FEN', 69, 28500000, 'Chobani Stadium', '#F97316', '#DC2626', '#FACC15', 'Mid-table', 'Predicted to finish around 11th', 'Fenerbahçe', 'Regional', 0, 'Fenerbahçe', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '47,911 all-seater', 5, 4, 'Turkish Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('tur-sl-galatasaray', 'Turkey', 'Süper Lig', 1, 'Galatasaray', 'GAL', 85, 52500000, 'Rams Park', '#0F766E', '#C8102E', '#111827', 'Title Challengers', 'Predicted to finish around 1st', 'Galatasaray', 'Continental', 0, 'Galatasaray', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '53,387 all-seater', 9, 8, 'Turkish Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('tur-sl-gaziantep', 'Turkey', 'Süper Lig', 1, 'Gaziantep', 'GAZ', 68, 27000000, 'Gaziantep Stadium', '#6B7280', '#1D4ED8', '#15803D', 'Mid-table', 'Predicted to finish around 14th', 'Gaziantep', 'Regional', 0, 'Gaziantep', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '30,320 all-seater', 5, 4, 'Turkish Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('tur-sl-genclerbirligi', 'Turkey', 'Süper Lig', 1, 'Gençlerbirliği', 'GEN', 70, 30000000, 'Eryaman Stadium', '#38BDF8', '#FACC15', '#F8FAFC', 'Top half', 'Predicted to finish around 7th', 'Gençlerbirliği', 'National', 0, 'Gençlerbirliği', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '20,672 all-seater', 6, 5, 'Turkish Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('tur-sl-goztepe', 'Turkey', 'Süper Lig', 1, 'Göztepe', 'GOZ', 71, 31500000, 'Gürsel Aksel Stadium', '#DC2626', '#111827', '#7C3AED', 'Continental Qualification', 'Predicted to finish around 5th', 'Göztepe', 'National', 0, 'Göztepe', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '23,376 all-seater', 6, 5, 'Turkish Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('tur-sl-kasimpasa', 'Turkey', 'Süper Lig', 1, 'Kasımpaşa', 'KAS', 70, 30000000, 'Recep Tayyip Erdoğan Stadium', '#C8102E', '#15803D', '#F97316', 'Top half', 'Predicted to finish around 8th', 'Kasımpaşa', 'National', 0, 'Kasımpaşa', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '13,797 all-seater', 6, 5, 'Turkish Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('tur-sl-kocaelispor', 'Turkey', 'Süper Lig', 1, 'Kocaelispor', 'KOC', 70, 30000000, 'Kocaeli Stadium', '#1D4ED8', '#F8FAFC', '#0F766E', 'Top half', 'Predicted to finish around 9th', 'Kocaelispor', 'National', 0, 'Kocaelispor', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '34,829 all-seater', 6, 5, 'Turkish Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('tur-sl-konyaspor', 'Turkey', 'Süper Lig', 1, 'Konyaspor', 'KON', 68, 27000000, 'Konya Metropolitan Municipality Stadium', '#FACC15', '#7C3AED', '#6B7280', 'Mid-table', 'Predicted to finish around 15th', 'Konyaspor', 'Regional', 0, 'Konyaspor', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '41,135 all-seater', 5, 4, 'Turkish Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('tur-sl-rizespor', 'Turkey', 'Süper Lig', 1, 'Rizespor', 'RIZ', 69, 28500000, 'Rize City Stadium', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Predicted to finish around 12th', 'Rizespor', 'Regional', 0, 'Rizespor', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '14,879 all-seater', 5, 4, 'Turkish Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('tur-sl-samsunspor', 'Turkey', 'Süper Lig', 1, 'Samsunspor', 'SAM', 70, 30000000, 'Samsun 19 Mayıs Stadium', '#15803D', '#0F766E', '#DC2626', 'Top half', 'Predicted to finish around 10th', 'Samsunspor', 'National', 0, 'Samsunspor', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '34,346 all-seater', 6, 5, 'Turkish Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('tur-sl-trabzonspor', 'Turkey', 'Süper Lig', 1, 'Trabzonspor', 'TRA', 79, 43500000, 'Papara Park', '#F8FAFC', '#6B7280', '#C8102E', 'Title Challengers', 'Predicted to finish around 2nd', 'Trabzonspor', 'Continental', 0, 'Trabzonspor', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '41,061 all-seater', 7, 6, 'Turkish Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.');

-- Additional continental entrants absent from the current league roster.
 official values unavailable.');

UPDATE tb_league
SET ucl = TRUE
WHERE id IN (
  'tur-sl-galatasaray',
  'tur-sl-fenerbahce'
);

UPDATE tb_league
SET uel = TRUE
WHERE id IN (
  'tur-sl-besiktas'
);

UPDATE tb_league
SET uecl = TRUE
WHERE id IN (
  'tur-sl-trabzonspor'
);
