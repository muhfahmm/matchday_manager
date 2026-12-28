-- Czechia - Czech First League
-- Participant set: 2026–27 Czech First League
-- Source: https://en.wikipedia.org/wiki/2026%E2%80%9327_Czech_First_League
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
('cze-cfl-1fcslovacko', 'Czechia', 'Czech First League', 1, '1. FC Slovácko', '1FC', 66, 24000000, 'Městský fotbalový stadion Miroslava Valenty', '#C8102E', '#15803D', '#F97316', 'Continental Qualification', 'Predicted to finish around 5th', '1. FC Slovácko', 'Regional', 0, '1. FC Slovácko', 'med', 'med', 'Professional', 'Ambitious', 'Okay', '8,000 all-seater', 5, 4, 'Czech Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('cze-cfl-acspartaprague', 'Czechia', 'Czech First League', 1, 'AC Sparta Prague', 'ACS', 78, 42000000, 'epet ARENA', '#1D4ED8', '#F8FAFC', '#0F766E', 'Title Challengers', 'Predicted to finish around 1st', 'AC Sparta Prague', 'Continental', 0, 'AC Sparta Prague', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '18,349 all-seater', 7, 6, 'Czech Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('cze-cfl-bohemians1905', 'Czechia', 'Czech First League', 1, 'Bohemians 1905', 'BOH', 65, 22500000, 'Ďolíček', '#FACC15', '#7C3AED', '#6B7280', 'Top half', 'Predicted to finish around 10th', 'Bohemians 1905', 'Regional', 0, 'Bohemians 1905', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '1,905 all-seater', 5, 4, 'Czech Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('cze-cfl-fcbanikostrava', 'Czechia', 'Czech First League', 1, 'FC Baník Ostrava', 'FCB', 67, 25500000, 'Městský stadion (Ostrava)', '#111827', '#F97316', '#38BDF8', 'Title Challengers', 'Predicted to finish around 2nd', 'FC Baník Ostrava', 'Regional', 0, 'FC Baník Ostrava', 'high', 'med', 'Professional', 'Ambitious', 'Okay', '15,081 all-seater', 5, 4, 'Czech Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('cze-cfl-fchradeckralove', 'Czechia', 'Czech First League', 1, 'FC Hradec Králové', 'FCH', 66, 24000000, 'Malšovická aréna', '#15803D', '#0F766E', '#DC2626', 'Continental Qualification', 'Predicted to finish around 6th', 'FC Hradec Králové', 'Regional', 0, 'FC Hradec Králové', 'med', 'med', 'Professional', 'Ambitious', 'Okay', '9,300 all-seater', 5, 4, 'Czech Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('cze-cfl-fcslovanliberec', 'Czechia', 'Czech First League', 1, 'FC Slovan Liberec', 'FCS', 65, 22500000, 'Stadion u Nisy', '#F8FAFC', '#6B7280', '#C8102E', 'Mid-table', 'Predicted to finish around 11th', 'FC Slovan Liberec', 'Regional', 0, 'FC Slovan Liberec', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '9,900 all-seater', 5, 4, 'Czech Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('cze-cfl-fcviktoriaplzen', 'Czechia', 'Czech First League', 1, 'FC Viktoria Plzeň', 'FCV', 64, 21000000, 'Doosan Arena', '#7C3AED', '#38BDF8', '#1D4ED8', 'Avoid relegation', 'Predicted to finish around 14th', 'FC Viktoria Plzeň', 'Regional', 0, 'FC Viktoria Plzeň', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '11,597 all-seater', 4, 3, 'Czech Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('cze-cfl-fczbrojovkabrno', 'Czechia', 'Czech First League', 1, 'FC Zbrojovka Brno', 'FCZ', 67, 25500000, 'Městský fotbalový stadion Srbská', '#F97316', '#DC2626', '#FACC15', 'Continental Qualification', 'Predicted to finish around 3rd', 'FC Zbrojovka Brno', 'Regional', 0, 'FC Zbrojovka Brno', 'high', 'med', 'Professional', 'Ambitious', 'Okay', '10,785 all-seater', 5, 4, 'Czech Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('cze-cfl-fczlin', 'Czechia', 'Czech First League', 1, 'FC Zlín', 'FCZ2', 67, 25500000, 'Letná Stadion (Zlín)', '#0F766E', '#C8102E', '#111827', 'Continental Qualification', 'Predicted to finish around 4th', 'FC Zlín', 'Regional', 0, 'FC Zlín', 'high', 'med', 'Professional', 'Ambitious', 'Okay', '5,898 all-seater', 5, 4, 'Czech Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('cze-cfl-fkjablonec', 'Czechia', 'Czech First League', 1, 'FK Jablonec', 'FKJ', 63, 19500000, 'Stadion Střelnice', '#6B7280', '#1D4ED8', '#15803D', 'Avoid relegation', 'Predicted to finish around 15th', 'FK Jablonec', 'Regional', 0, 'FK Jablonec', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '5,690 all-seater', 4, 3, 'Czech Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('cze-cfl-fkmladaboleslav', 'Czechia', 'Czech First League', 1, 'FK Mladá Boleslav', 'FKM', 63, 19500000, 'Lokotrans Aréna', '#38BDF8', '#FACC15', '#F8FAFC', 'Avoid relegation', 'Predicted to finish around 16th', 'FK Mladá Boleslav', 'Regional', 0, 'FK Mladá Boleslav', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '5,000 all-seater', 4, 3, 'Czech Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('cze-cfl-fkpardubice', 'Czechia', 'Czech First League', 1, 'FK Pardubice', 'FKP', 66, 24000000, 'CFIG Arena', '#DC2626', '#111827', '#7C3AED', 'Top half', 'Predicted to finish around 7th', 'FK Pardubice', 'Regional', 0, 'FK Pardubice', 'med', 'med', 'Professional', 'Ambitious', 'Okay', '4,620 all-seater', 5, 4, 'Czech Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('cze-cfl-fkteplice', 'Czechia', 'Czech First League', 1, 'FK Teplice', 'FKT', 65, 22500000, 'Na Stínadlech', '#C8102E', '#15803D', '#F97316', 'Mid-table', 'Predicted to finish around 12th', 'FK Teplice', 'Regional', 0, 'FK Teplice', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '17,078 all-seater', 5, 4, 'Czech Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('cze-cfl-skartisbrno', 'Czechia', 'Czech First League', 1, 'SK Artis Brno', 'SKA', 66, 24000000, 'Městský fotbalový stadion Srbská', '#1D4ED8', '#F8FAFC', '#0F766E', 'Top half', 'Predicted to finish around 8th', 'SK Artis Brno', 'Regional', 0, 'SK Artis Brno', 'med', 'med', 'Professional', 'Ambitious', 'Okay', '10,785 all-seater', 5, 4, 'Czech Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('cze-cfl-sksigmaolomouc', 'Czechia', 'Czech First League', 1, 'SK Sigma Olomouc', 'SKS', 66, 24000000, 'Andrův stadion', '#FACC15', '#7C3AED', '#6B7280', 'Top half', 'Predicted to finish around 9th', 'SK Sigma Olomouc', 'Regional', 0, 'SK Sigma Olomouc', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '12,474 all-seater', 5, 4, 'Czech Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('cze-cfl-skslaviaprague', 'Czechia', 'Czech First League', 1, 'SK Slavia Prague', 'SKS2', 65, 22500000, 'Fortuna Arena', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Predicted to finish around 13th', 'SK Slavia Prague', 'Regional', 0, 'SK Slavia Prague', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '19,370 all-seater', 5, 4, 'Czech Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.');

-- Additional continental entrants absent from the current league roster.
INSERT INTO tb_league (id, country, league, tier, club_name, shortname, ovr, transfer_budget, stadium_name, kit_home_style, kit_away_style, kit_third_style, board_expectation, prediction, based_city, reputation_label, founded, nickname, board_culture, supporter_culture, club_status, owner_status, finances, stadium_capacity, training_facilities, youth_facilities, cup_competitions, notable_rivals, transfer_policy) VALUES
('cze-cfl-spartaprague', 'Czechia', 'Czech First League', 1, 'Sparta Prague', 'SPS', 65, 17000000, 'Not listed', '#C8102E', '#F97316', '#38BDF8', 'Continental Qualification', 'Continental participant', 'Sparta Prague', 'Continental', 0, 'Sparta Prague', 'med', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 5, 4, 'Czech Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.');

UPDATE tb_league
SET ucl = TRUE
WHERE id IN (
  'cze-cfl-skslaviaprague'
);

UPDATE tb_league
SET uel = TRUE
WHERE id IN (
  'cze-cfl-spartaprague',
  'cze-cfl-fcviktoriaplzen'
);

UPDATE tb_league
SET uecl = TRUE
WHERE id IN (
  'cze-cfl-fkjablonec'
);
