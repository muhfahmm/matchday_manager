-- Portugal - Primeira Liga
-- Participant set: 2026–27 Primeira Liga
-- Source: https://en.wikipedia.org/wiki/2026%E2%80%9327_Primeira_Liga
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
('por-pl-academicodeviseu', 'Portugal', 'Primeira Liga', 1, 'Académico de Viseu', 'ACA', 69, 28500000, '2nd in LP 2', '#C8102E', '#15803D', '#F97316', 'Mid-table', 'Predicted to finish around 13th', 'Académico de Viseu', 'Regional', 0, 'Académico de Viseu', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '6,912 all-seater', 5, 4, 'Taça de Portugal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('por-pl-alverca', 'Portugal', 'Primeira Liga', 1, 'Alverca', 'ALV', 69, 28500000, '11th in PL', '#1D4ED8', '#F8FAFC', '#0F766E', 'Mid-table', 'Predicted to finish around 14th', 'Alverca', 'Regional', 0, 'Alverca', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '6,932 all-seater', 5, 4, 'Taça de Portugal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('por-pl-arouca', 'Portugal', 'Primeira Liga', 1, 'Arouca', 'ARO', 70, 30000000, '8th in PL', '#FACC15', '#7C3AED', '#6B7280', 'Top half', 'Predicted to finish around 9th', 'Arouca', 'National', 0, 'Arouca', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '5,000 all-seater', 6, 5, 'Taça de Portugal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('por-pl-benfica', 'Portugal', 'Primeira Liga', 1, 'Benfica', 'BEN', 85, 52500000, '3rd in PL', '#111827', '#F97316', '#38BDF8', 'Title Challengers', 'Predicted to finish around 1st', 'Benfica', 'Continental', 0, 'Benfica', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '68,100 all-seater', 9, 8, 'Taça de Portugal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('por-pl-braga', 'Portugal', 'Primeira Liga', 1, 'Braga', 'BRA', 80, 45000000, '4th in PL', '#15803D', '#0F766E', '#DC2626', 'Continental Qualification', 'Predicted to finish around 4th', 'Braga', 'Continental', 0, 'Braga', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '30,286 all-seater', 8, 7, 'Taça de Portugal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('por-pl-casapia', 'Portugal', 'Primeira Liga', 1, 'Casa Pia', 'CAS', 67, 25500000, '16th in PL', '#F8FAFC', '#6B7280', '#C8102E', 'Avoid relegation', 'Predicted to finish around 17th', 'Casa Pia', 'Regional', 0, 'Casa Pia', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '7,000 all-seater', 5, 4, 'Taça de Portugal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('por-pl-estorilpraia', 'Portugal', 'Primeira Liga', 1, 'Estoril Praia', 'EST', 70, 30000000, '10th in PL', '#7C3AED', '#38BDF8', '#1D4ED8', 'Top half', 'Predicted to finish around 10th', 'Estoril Praia', 'National', 0, 'Estoril Praia', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '5,094 all-seater', 6, 5, 'Taça de Portugal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('por-pl-estreladaamadora', 'Portugal', 'Primeira Liga', 1, 'Estrela da Amadora', 'EST2', 71, 31500000, '15th in PL', '#F97316', '#DC2626', '#FACC15', 'Continental Qualification', 'Predicted to finish around 5th', 'Estrela da Amadora', 'National', 0, 'Estrela da Amadora', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '9,288 all-seater', 6, 5, 'Taça de Portugal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('por-pl-famalicao', 'Portugal', 'Primeira Liga', 1, 'Famalicão', 'FAM', 70, 30000000, '5th in PL', '#0F766E', '#C8102E', '#111827', 'Mid-table', 'Predicted to finish around 11th', 'Famalicão', 'National', 0, 'Famalicão', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '5,186 all-seater', 6, 5, 'Taça de Portugal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('por-pl-gilvicente', 'Portugal', 'Primeira Liga', 1, 'Gil Vicente', 'GIL', 71, 31500000, '6th in PL', '#6B7280', '#1D4ED8', '#15803D', 'Continental Qualification', 'Predicted to finish around 6th', 'Gil Vicente', 'National', 0, 'Gil Vicente', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '12,046 all-seater', 6, 5, 'Taça de Portugal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('por-pl-maritimo', 'Portugal', 'Primeira Liga', 1, 'Marítimo', 'MAR', 68, 27000000, '1st in LP 2', '#38BDF8', '#FACC15', '#F8FAFC', 'Avoid relegation', 'Predicted to finish around 16th', 'Marítimo', 'Regional', 0, 'Marítimo', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '10,600 all-seater', 5, 4, 'Taça de Portugal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('por-pl-moreirense', 'Portugal', 'Primeira Liga', 1, 'Moreirense', 'MOR', 71, 31500000, '7th in PL', '#DC2626', '#111827', '#7C3AED', 'Top half', 'Predicted to finish around 7th', 'Moreirense', 'National', 0, 'Moreirense', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '6,150 all-seater', 6, 5, 'Taça de Portugal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('por-pl-nacional', 'Portugal', 'Primeira Liga', 1, 'Nacional', 'NAC', 67, 25500000, '14th in PL', '#C8102E', '#15803D', '#F97316', 'Avoid relegation', 'Predicted to finish around 18th', 'Nacional', 'Regional', 0, 'Nacional', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '5,200 all-seater', 5, 4, 'Taça de Portugal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('por-pl-porto', 'Portugal', 'Primeira Liga', 1, 'Porto', 'POR', 85, 52500000, '1st in PL', '#1D4ED8', '#F8FAFC', '#0F766E', 'Title Challengers', 'Predicted to finish around 2nd', 'Porto', 'Continental', 0, 'Porto', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '50,033 all-seater', 9, 8, 'Taça de Portugal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('por-pl-rioave', 'Portugal', 'Primeira Liga', 1, 'Rio Ave', 'RIO', 71, 31500000, '12th in PL', '#FACC15', '#7C3AED', '#6B7280', 'Top half', 'Predicted to finish around 8th', 'Rio Ave', 'National', 0, 'Rio Ave', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '5,300 all-seater', 6, 5, 'Taça de Portugal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('por-pl-santaclara', 'Portugal', 'Primeira Liga', 1, 'Santa Clara', 'SAN', 70, 30000000, '13th in PL', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Predicted to finish around 12th', 'Santa Clara', 'National', 0, 'Santa Clara', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '12,500 all-seater', 6, 5, 'Taça de Portugal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('por-pl-sportingcp', 'Portugal', 'Primeira Liga', 1, 'Sporting CP', 'SPO', 85, 52500000, '2nd in PL', '#15803D', '#0F766E', '#DC2626', 'Continental Qualification', 'Predicted to finish around 3rd', 'Sporting CP', 'Continental', 0, 'Sporting CP', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '52,095 all-seater', 9, 8, 'Taça de Portugal', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('por-pl-vitoriadeguimaraes', 'Portugal', 'Primeira Liga', 1, 'Vitória de Guimarães', 'VIT', 69, 28500000, '9th in PL', '#F8FAFC', '#6B7280', '#C8102E', 'Mid-table', 'Predicted to finish around 15th', 'Vitória de Guimarães', 'Regional', 0, 'Vitória de Guimarães', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '30,029 all-seater', 5, 4, 'Taça de Portugal', 'Not listed', 'Gameplay profile values are estimates, not official club data.');

UPDATE tb_league
SET ucl = TRUE
WHERE id IN (
  'por-pl-porto',
  'por-pl-sportingcp'
);

UPDATE tb_league
SET uel = TRUE
WHERE id IN (
  'por-pl-benfica'
);

UPDATE tb_league
SET uecl = TRUE
WHERE id IN (
  'por-pl-braga'
);
