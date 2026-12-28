-- Belgium - Belgian Pro League
-- Participant set: 2026–27 Belgian Pro League
-- Source: https://en.wikipedia.org/wiki/2026%E2%80%9327_Belgian_Pro_League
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
('bel-bpl-anderlecht', 'Belgium', 'Belgian Pro League', 1, 'Anderlecht', 'AND', 78, 42000000, 'Constant Vanden Stock Stadium', '#C8102E', '#15803D', '#F97316', 'Continental Qualification', 'Predicted to finish around 3rd', 'Brussels', 'Continental', 0, 'Anderlecht', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '21,500 all-seater', 7, 6, 'Belgian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('bel-bpl-antwerp', 'Belgium', 'Belgian Pro League', 1, 'Antwerp', 'ANT', 75, 37500000, 'Bosuilstadion', '#1D4ED8', '#F8FAFC', '#0F766E', 'Continental Qualification', 'Predicted to finish around 6th', 'Antwerp', 'National', 0, 'Antwerp', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '21,000 all-seater', 7, 6, 'Belgian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('bel-bpl-beveren', 'Belgium', 'Belgian Pro League', 1, 'Beveren', 'BEV', 66, 24000000, 'Freethiel Stadion', '#FACC15', '#7C3AED', '#6B7280', 'Mid-table', 'Predicted to finish around 11th', 'Beveren', 'Regional', 0, 'Beveren', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '4,068 all-seater', 5, 4, 'Belgian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('bel-bpl-cerclebrugge', 'Belgium', 'Belgian Pro League', 1, 'Cercle Brugge', 'CER', 66, 24000000, 'Jan Breydel Stadium', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Predicted to finish around 12th', 'Bruges', 'Regional', 0, 'Cercle Brugge', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '29,042 all-seater', 5, 4, 'Belgian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('bel-bpl-charleroi', 'Belgium', 'Belgian Pro League', 1, 'Charleroi', 'CHA', 66, 24000000, 'Stade du Pays de Charleroi', '#15803D', '#0F766E', '#DC2626', 'Mid-table', 'Predicted to finish around 13th', 'Charleroi', 'Regional', 0, 'Charleroi', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '14,000 all-seater', 5, 4, 'Belgian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('bel-bpl-clubbrugge', 'Belgium', 'Belgian Pro League', 1, 'Club Brugge', 'CLU', 80, 45000000, 'Jan Breydel Stadium', '#F8FAFC', '#6B7280', '#C8102E', 'Title Challengers', 'Predicted to finish around 1st', 'Bruges', 'Continental', 0, 'Club Brugge', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '29,042 all-seater', 8, 7, 'Belgian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('bel-bpl-genk', 'Belgium', 'Belgian Pro League', 1, 'Genk', 'GEN', 77, 40500000, 'Cegeka Arena', '#7C3AED', '#38BDF8', '#1D4ED8', 'Continental Qualification', 'Predicted to finish around 4th', 'Genk', 'National', 0, 'Genk', 'high', 'med', 'Professional', 'Ambitious', 'Secure', '24,956 all-seater', 7, 6, 'Belgian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('bel-bpl-gent', 'Belgium', 'Belgian Pro League', 1, 'Gent', 'GEN2', 76, 39000000, 'Planet Group Arena', '#F97316', '#DC2626', '#FACC15', 'Continental Qualification', 'Predicted to finish around 5th', 'Ghent', 'National', 0, 'Gent', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '20,000 all-seater', 7, 6, 'Belgian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('bel-bpl-kortrijk', 'Belgium', 'Belgian Pro League', 1, 'Kortrijk', 'KOR', 68, 27000000, 'Guldensporen Stadion', '#0F766E', '#C8102E', '#111827', 'Top half', 'Predicted to finish around 9th', 'Kortrijk', 'Regional', 0, 'Kortrijk', 'med', 'med', 'Professional', 'Ambitious', 'Okay', '9,399 all-seater', 5, 4, 'Belgian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('bel-bpl-lalouviere', 'Belgium', 'Belgian Pro League', 1, 'La Louvière', 'LAL', 69, 28500000, 'Easi Arena', '#6B7280', '#1D4ED8', '#15803D', 'Top half', 'Predicted to finish around 7th', 'La Louvière', 'Regional', 0, 'La Louvière', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '8,050 all-seater', 5, 4, 'Belgian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('bel-bpl-lommelsk', 'Belgium', 'Belgian Pro League', 1, 'Lommel SK', 'LOM', 69, 28500000, 'Soevereinstadion', '#38BDF8', '#FACC15', '#F8FAFC', 'Top half', 'Predicted to finish around 8th', 'Lommel', 'Regional', 0, 'Lommel SK', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '1,986 all-seater', 5, 4, 'Belgian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('bel-bpl-mechelen', 'Belgium', 'Belgian Pro League', 1, 'Mechelen', 'MEC', 66, 24000000, 'AFAS-stadion Achter de Kazerne', '#DC2626', '#111827', '#7C3AED', 'Mid-table', 'Predicted to finish around 14th', 'Mechelen', 'Regional', 0, 'Mechelen', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '16,700 all-seater', 5, 4, 'Belgian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('bel-bpl-ohleuven', 'Belgium', 'Belgian Pro League', 1, 'OH Leuven', 'OHL', 66, 24000000, 'Den Dreef', '#C8102E', '#15803D', '#F97316', 'Mid-table', 'Predicted to finish around 15th', 'Leuven', 'Regional', 0, 'OH Leuven', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '10,000 all-seater', 5, 4, 'Belgian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('bel-bpl-sinttruiden', 'Belgium', 'Belgian Pro League', 1, 'Sint-Truiden', 'SIN', 65, 22500000, 'Stayen', '#1D4ED8', '#F8FAFC', '#0F766E', 'Avoid relegation', 'Predicted to finish around 18th', 'Sint-Truiden', 'Regional', 0, 'Sint-Truiden', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '14,600 all-seater', 5, 4, 'Belgian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('bel-bpl-standardliege', 'Belgium', 'Belgian Pro League', 1, 'Standard Liège', 'STA', 66, 24000000, 'Stade Maurice Dufrasne', '#FACC15', '#7C3AED', '#6B7280', 'Avoid relegation', 'Predicted to finish around 16th', 'Liège', 'Regional', 0, 'Standard Liège', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '30,023 all-seater', 5, 4, 'Belgian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('bel-bpl-unionsg', 'Belgium', 'Belgian Pro League', 1, 'Union SG', 'UNI', 79, 43500000, 'Stade Joseph Marien', '#111827', '#F97316', '#38BDF8', 'Title Challengers', 'Predicted to finish around 2nd', 'Forest', 'Continental', 0, 'Union SG', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '9,400 all-seater', 7, 6, 'Belgian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('bel-bpl-westerlo', 'Belgium', 'Belgian Pro League', 1, 'Westerlo', 'WES', 68, 27000000, 'Het Kuipje', '#15803D', '#0F766E', '#DC2626', 'Top half', 'Predicted to finish around 10th', 'Westerlo', 'Regional', 0, 'Westerlo', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 5, 4, 'Belgian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('bel-bpl-zultewaregem', 'Belgium', 'Belgian Pro League', 1, 'Zulte Waregem', 'ZUL', 66, 24000000, 'Regenboogstadion', '#F8FAFC', '#6B7280', '#C8102E', 'Avoid relegation', 'Predicted to finish around 17th', 'Waregem', 'Regional', 0, 'Zulte Waregem', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '5,381 all-seater', 5, 4, 'Belgian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.');

-- Additional continental entrants absent from the current league roster.
INSERT INTO tb_league (id, country, league, tier, club_name, shortname, ovr, transfer_budget, stadium_name, kit_home_style, kit_away_style, kit_third_style, board_expectation, prediction, based_city, reputation_label, founded, nickname, board_culture, supporter_culture, club_status, owner_status, finances, stadium_capacity, training_facilities, youth_facilities, cup_competitions, notable_rivals, transfer_policy) VALUES
('bel-bpl-unionsaintgilloise', 'Belgium', 'Belgian Pro League', 1, 'Union Saint-Gilloise', 'USG', 65, 17000000, 'Not listed', '#0F766E', '#15803D', '#111827', 'Continental Qualification', 'Continental participant', 'Union Saint-Gilloise', 'Continental', 0, 'Union Saint-Gilloise', 'med', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 5, 4, 'Belgian Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.');

UPDATE tb_league
SET ucl = TRUE
WHERE id IN (
  'bel-bpl-clubbrugge'
);

UPDATE tb_league
SET uel = TRUE
WHERE id IN (
  'bel-bpl-unionsaintgilloise',
  'bel-bpl-anderlecht'
);

UPDATE tb_league
SET uecl = TRUE
WHERE id IN (
  'bel-bpl-sinttruiden',
  'bel-bpl-gent'
);
