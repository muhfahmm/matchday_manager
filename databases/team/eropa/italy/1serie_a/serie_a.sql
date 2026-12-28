-- Italy - Serie A
-- Participant set: 2026–27 Serie A
-- Source: https://en.wikipedia.org/wiki/2026%E2%80%9327_Serie_A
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
('ita-sa-acmilan', 'Italy', 'Serie A', 1, 'AC Milan', 'ACM', 85, 52500000, 'San Siro', '#C8102E', '#15803D', '#F97316', 'Title Challengers', 'Predicted to finish around 2nd', 'AC Milan', 'Continental', 0, 'AC Milan', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '75,710 all-seater', 9, 8, 'Coppa Italia', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ita-sa-atalanta', 'Italy', 'Serie A', 1, 'Atalanta', 'ATA', 82, 48000000, 'New Balance Arena', '#1D4ED8', '#F8FAFC', '#0F766E', 'Continental Qualification', 'Predicted to finish around 6th', 'Atalanta', 'Continental', 0, 'Atalanta', 'med', 'med', 'Professional', 'Ambitious', 'Rich', '23,439 all-seater', 8, 7, 'Coppa Italia', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ita-sa-bologna', 'Italy', 'Serie A', 1, 'Bologna', 'BOL', 79, 43500000, 'Stadio Renato Dall''Ara', '#FACC15', '#7C3AED', '#6B7280', 'Top half', 'Predicted to finish around 8th', 'Bologna', 'Continental', 0, 'Bologna', 'med', 'med', 'Professional', 'Ambitious', 'Rich', '1,909 all-seater', 7, 6, 'Coppa Italia', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ita-sa-cagliari', 'Italy', 'Serie A', 1, 'Cagliari', 'CAG', 72, 33000000, 'Unipol Domus', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Predicted to finish around 17th', 'Cagliari', 'National', 0, 'Cagliari', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '16,416 all-seater', 6, 5, 'Coppa Italia', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ita-sa-como', 'Italy', 'Serie A', 1, 'Como', 'COM', 74, 36000000, 'Stadio Giuseppe Sinigaglia', '#15803D', '#0F766E', '#DC2626', 'Top half', 'Predicted to finish around 10th', 'Como', 'National', 0, 'Como', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '1,907 all-seater', 6, 5, 'Coppa Italia', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ita-sa-fiorentina', 'Italy', 'Serie A', 1, 'Fiorentina', 'FIO', 79, 43500000, 'Stadio Artemio Franchi', '#F8FAFC', '#6B7280', '#C8102E', 'Top half', 'Predicted to finish around 9th', 'Fiorentina', 'Continental', 0, 'Fiorentina', 'med', 'med', 'Professional', 'Ambitious', 'Rich', '43,118 all-seater', 7, 6, 'Coppa Italia', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ita-sa-frosinone', 'Italy', 'Serie A', 1, 'Frosinone', 'FRO', 73, 34500000, 'Stadio Benito Stirpe', '#7C3AED', '#38BDF8', '#1D4ED8', 'Mid-table', 'Predicted to finish around 11th', 'Frosinone', 'National', 0, 'Frosinone', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '16,227 all-seater', 6, 5, 'Coppa Italia', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ita-sa-genoa', 'Italy', 'Serie A', 1, 'Genoa', 'GEN', 71, 31500000, 'Stadio Luigi Ferraris', '#F97316', '#DC2626', '#FACC15', 'Avoid relegation', 'Predicted to finish around 19th', 'Genoa', 'National', 0, 'Genoa', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '33,205 all-seater', 6, 5, 'Coppa Italia', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ita-sa-intermilan', 'Italy', 'Serie A', 1, 'Inter Milan', 'INT', 87, 55500000, 'Stadio Giuseppe Meazza', '#0F766E', '#C8102E', '#111827', 'Title Challengers', 'Predicted to finish around 1st', 'Inter Milan', 'Worldwide', 0, 'Inter Milan', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '75,710 all-seater', 9, 8, 'Coppa Italia', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ita-sa-juventus', 'Italy', 'Serie A', 1, 'Juventus', 'JUV', 85, 52500000, 'Allianz Stadium', '#6B7280', '#1D4ED8', '#15803D', 'Continental Qualification', 'Predicted to finish around 3rd', 'Juventus', 'Continental', 0, 'Juventus', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '41,507 all-seater', 9, 8, 'Coppa Italia', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ita-sa-lazio', 'Italy', 'Serie A', 1, 'Lazio', 'LAZ', 81, 46500000, 'Stadio Olimpico', '#38BDF8', '#FACC15', '#F8FAFC', 'Top half', 'Predicted to finish around 7th', 'Lazio', 'Continental', 0, 'Lazio', 'med', 'med', 'Professional', 'Ambitious', 'Rich', '70,634 all-seater', 8, 7, 'Coppa Italia', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ita-sa-lecce', 'Italy', 'Serie A', 1, 'Lecce', 'LEC', 72, 33000000, 'Stadio Via del Mare-Ettore Giardiniero', '#DC2626', '#111827', '#7C3AED', 'Avoid relegation', 'Predicted to finish around 18th', 'Lecce', 'National', 0, 'Lecce', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '30,354 all-seater', 6, 5, 'Coppa Italia', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ita-sa-monza', 'Italy', 'Serie A', 1, 'Monza', 'MON', 73, 34500000, 'Stadio Brianteo', '#C8102E', '#15803D', '#F97316', 'Mid-table', 'Predicted to finish around 12th', 'Monza', 'National', 0, 'Monza', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '17,102 all-seater', 6, 5, 'Coppa Italia', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ita-sa-napoli', 'Italy', 'Serie A', 1, 'Napoli', 'NAP', 85, 52500000, 'Stadio Diego Armando Maradona', '#1D4ED8', '#F8FAFC', '#0F766E', 'Continental Qualification', 'Predicted to finish around 4th', 'Napoli', 'Continental', 0, 'Napoli', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '54,732 all-seater', 9, 8, 'Coppa Italia', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ita-sa-parma', 'Italy', 'Serie A', 1, 'Parma', 'PAR', 73, 34500000, 'Stadio Ennio Tardini', '#FACC15', '#7C3AED', '#6B7280', 'Mid-table', 'Predicted to finish around 13th', 'Parma', 'National', 0, 'Parma', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '1,913 all-seater', 6, 5, 'Coppa Italia', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ita-sa-roma', 'Italy', 'Serie A', 1, 'Roma', 'ROM', 83, 49500000, 'Stadio Olimpico', '#111827', '#F97316', '#38BDF8', 'Continental Qualification', 'Predicted to finish around 5th', 'Roma', 'Continental', 0, 'Roma', 'med', 'med', 'Professional', 'Ambitious', 'Rich', '70,634 all-seater', 8, 7, 'Coppa Italia', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ita-sa-sassuolo', 'Italy', 'Serie A', 1, 'Sassuolo', 'SAS', 73, 34500000, 'Mapei Stadium – Città del Tricolore', '#15803D', '#0F766E', '#DC2626', 'Mid-table', 'Predicted to finish around 14th', 'Sassuolo', 'National', 0, 'Sassuolo', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '21,515 all-seater', 6, 5, 'Coppa Italia', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ita-sa-torino', 'Italy', 'Serie A', 1, 'Torino', 'TOR', 71, 31500000, 'Stadio Olimpico Grande Torino', '#F8FAFC', '#6B7280', '#C8102E', 'Avoid relegation', 'Predicted to finish around 20th', 'Torino', 'National', 0, 'Torino', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '28,177 all-seater', 6, 5, 'Coppa Italia', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ita-sa-udinese', 'Italy', 'Serie A', 1, 'Udinese', 'UDI', 73, 34500000, 'Bluenergy Stadium', '#7C3AED', '#38BDF8', '#1D4ED8', 'Mid-table', 'Predicted to finish around 15th', 'Udinese', 'National', 0, 'Udinese', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '25,132 all-seater', 6, 5, 'Coppa Italia', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ita-sa-venezia', 'Italy', 'Serie A', 1, 'Venezia', 'VEN', 73, 34500000, 'Stadio Pier Luigi Penzo', '#F97316', '#DC2626', '#FACC15', 'Mid-table', 'Predicted to finish around 16th', 'Venezia', 'National', 0, 'Venezia', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '12,048 all-seater', 6, 5, 'Coppa Italia', 'Not listed', 'Gameplay profile values are estimates, not official club data.');

UPDATE tb_league
SET ucl = TRUE
WHERE id IN (
  'ita-sa-intermilan',
  'ita-sa-napoli',
  'ita-sa-roma',
  'ita-sa-como'
);

UPDATE tb_league
SET uel = TRUE
WHERE id IN (
  'ita-sa-acmilan',
  'ita-sa-juventus'
);

UPDATE tb_league
SET uecl = TRUE
WHERE id IN (
  'ita-sa-atalanta'
);
