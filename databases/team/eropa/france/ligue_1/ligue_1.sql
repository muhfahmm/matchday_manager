-- France - Ligue 1
-- Participant set: 2026–27 Ligue 1
-- Source: https://en.wikipedia.org/wiki/2026%E2%80%9327_Ligue_1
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
('fra-l1-angers', 'France', 'Ligue 1', 1, 'Angers', 'ANG', 72, 33000000, 'Stade Raymond Kopa', '#C8102E', '#15803D', '#F97316', 'Mid-table', 'Predicted to finish around 11th', 'Angers', 'National', 0, 'Angers', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '19,800 all-seater', 6, 5, 'Coupe de France', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('fra-l1-auxerre', 'France', 'Ligue 1', 1, 'Auxerre', 'AUX', 71, 31500000, 'Stade Abbé Deschamps', '#1D4ED8', '#F8FAFC', '#0F766E', 'Mid-table', 'Predicted to finish around 14th', 'Auxerre', 'National', 0, 'Auxerre', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '17,897 all-seater', 6, 5, 'Coupe de France', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('fra-l1-brest', 'France', 'Ligue 1', 1, 'Brest', 'BRE', 71, 31500000, 'Stade Francis-Le Blé', '#FACC15', '#7C3AED', '#6B7280', 'Mid-table', 'Predicted to finish around 15th', 'Brest', 'National', 0, 'Brest', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '15,220 all-seater', 6, 5, 'Coupe de France', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('fra-l1-lehavre', 'France', 'Ligue 1', 1, 'Le Havre', 'LEH', 70, 30000000, 'Stade CMA CGM Océane', '#111827', '#F97316', '#38BDF8', 'Avoid relegation', 'Predicted to finish around 16th', 'Le Havre', 'National', 0, 'Le Havre', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '25,181 all-seater', 6, 5, 'Coupe de France', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('fra-l1-lemans', 'France', 'Ligue 1', 1, 'Le Mans', 'LEM', 72, 33000000, 'Stade Marie-Marvingt', '#15803D', '#0F766E', '#DC2626', 'Mid-table', 'Predicted to finish around 12th', 'Le Mans', 'National', 0, 'Le Mans', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '25,064 all-seater', 6, 5, 'Coupe de France', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('fra-l1-lens', 'France', 'Ligue 1', 1, 'Lens', 'LEN', 78, 42000000, 'Stade Bollaert-Delelis', '#F8FAFC', '#6B7280', '#C8102E', 'Continental Qualification', 'Predicted to finish around 6th', 'Lens', 'Continental', 0, 'Lens', 'med', 'med', 'Professional', 'Ambitious', 'Rich', '38,223 all-seater', 7, 6, 'Coupe de France', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('fra-l1-lille', 'France', 'Ligue 1', 1, 'Lille', 'LIL', 79, 43500000, 'Decathlon Arena – Stade Pierre-Mauroy', '#7C3AED', '#38BDF8', '#1D4ED8', 'Continental Qualification', 'Predicted to finish around 5th', 'Lille', 'Continental', 0, 'Lille', 'med', 'med', 'Professional', 'Ambitious', 'Rich', '50,186 all-seater', 7, 6, 'Coupe de France', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('fra-l1-lorient', 'France', 'Ligue 1', 1, 'Lorient', 'LOR', 72, 33000000, 'Stade du Moustoir', '#F97316', '#DC2626', '#FACC15', 'Mid-table', 'Predicted to finish around 13th', 'Lorient', 'National', 0, 'Lorient', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '18,110 all-seater', 6, 5, 'Coupe de France', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('fra-l1-lyon', 'France', 'Ligue 1', 1, 'Lyon', 'LYO', 80, 45000000, 'Groupama Stadium', '#0F766E', '#C8102E', '#111827', 'Continental Qualification', 'Predicted to finish around 3rd', 'Lyon', 'Continental', 0, 'Lyon', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '59,186 all-seater', 8, 7, 'Coupe de France', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('fra-l1-marseille', 'France', 'Ligue 1', 1, 'Marseille', 'MAR', 81, 46500000, 'CEPAC Vélodrome', '#6B7280', '#1D4ED8', '#15803D', 'Title Challengers', 'Predicted to finish around 2nd', 'Marseille', 'Continental', 0, 'Marseille', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '67,394 all-seater', 8, 7, 'Coupe de France', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('fra-l1-monaco', 'France', 'Ligue 1', 1, 'Monaco', 'MON', 80, 45000000, 'Stade Louis II', '#38BDF8', '#FACC15', '#F8FAFC', 'Continental Qualification', 'Predicted to finish around 4th', 'Monaco', 'Continental', 0, 'Monaco', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '16,360 all-seater', 8, 7, 'Coupe de France', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('fra-l1-nice', 'France', 'Ligue 1', 1, 'Nice', 'NIC', 76, 39000000, 'Allianz Riviera', '#DC2626', '#111827', '#7C3AED', 'Top half', 'Predicted to finish around 8th', 'Nice', 'National', 0, 'Nice', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '36,178 all-seater', 7, 6, 'Coupe de France', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('fra-l1-parisfc', 'France', 'Ligue 1', 1, 'Paris FC', 'PAR', 69, 28500000, 'Stade Jean-Bouin', '#C8102E', '#15803D', '#F97316', 'Avoid relegation', 'Predicted to finish around 18th', 'Paris FC', 'Regional', 0, 'Paris FC', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '20,000 all-seater', 5, 4, 'Coupe de France', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('fra-l1-parissaintgermain', 'France', 'Ligue 1', 1, 'Paris Saint-Germain', 'PAR2', 88, 57000000, 'Parc des Princes', '#1D4ED8', '#F8FAFC', '#0F766E', 'Title Challengers', 'Predicted to finish around 1st', 'Paris Saint-Germain', 'Worldwide', 0, 'Paris Saint-Germain', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '47,926 all-seater', 9, 8, 'Coupe de France', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('fra-l1-rennes', 'France', 'Ligue 1', 1, 'Rennes', 'REN', 77, 40500000, 'Roazhon Park', '#FACC15', '#7C3AED', '#6B7280', 'Top half', 'Predicted to finish around 7th', 'Rennes', 'National', 0, 'Rennes', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '29,778 all-seater', 7, 6, 'Coupe de France', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('fra-l1-strasbourg', 'France', 'Ligue 1', 1, 'Strasbourg', 'STR', 75, 37500000, 'Stade de la Meinau', '#111827', '#F97316', '#38BDF8', 'Top half', 'Predicted to finish around 9th', 'Strasbourg', 'National', 0, 'Strasbourg', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '32,000 all-seater', 7, 6, 'Coupe de France', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('fra-l1-toulouse', 'France', 'Ligue 1', 1, 'Toulouse', 'TOU', 73, 34500000, 'Stadium de Toulouse', '#15803D', '#0F766E', '#DC2626', 'Top half', 'Predicted to finish around 10th', 'Toulouse', 'National', 0, 'Toulouse', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '33,150 all-seater', 6, 5, 'Coupe de France', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('fra-l1-troyes', 'France', 'Ligue 1', 1, 'Troyes', 'TRO', 70, 30000000, 'Stade de l''Aube', '#F8FAFC', '#6B7280', '#C8102E', 'Avoid relegation', 'Predicted to finish around 17th', 'Troyes', 'National', 0, 'Troyes', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '21,877 all-seater', 6, 5, 'Coupe de France', 'Not listed', 'Gameplay profile values are estimates, not official club data.');

UPDATE tb_league
SET ucl = TRUE
WHERE id IN (
  'fra-l1-parissaintgermain',
  'fra-l1-lens',
  'fra-l1-lille'
);

UPDATE tb_league
SET uel = TRUE
WHERE id IN (
  'fra-l1-marseille',
  'fra-l1-rennes',
  'fra-l1-lyon'
);

UPDATE tb_league
SET uecl = TRUE
WHERE id IN (
  'fra-l1-monaco'
);
