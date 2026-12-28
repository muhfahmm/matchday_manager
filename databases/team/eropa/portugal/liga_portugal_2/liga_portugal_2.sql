﻿-- Portugal - Liga Portugal 2 (cup qualifier)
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

-- Portugal - Liga Portugal 2 (screenshot roster)
INSERT IGNORE INTO tb_league
  (id, country, league, tier, club_name, shortname, ovr, transfer_budget, stadium_name, kit_home_style, kit_away_style, kit_third_style, board_expectation, prediction, based_city, reputation_label, founded, nickname, board_culture, supporter_culture, club_status, owner_status, finances, stadium_capacity, training_facilities, youth_facilities, cup_competitions, notable_rivals, transfer_policy)
VALUES
('por-lp2-lusitanialourosa', 'Portugal', 'Liga Portugal 2', 2, 'Lusitânia Lourosa', 'LUS', 57, 6000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Lusitânia Lourosa', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('por-lp2-slbenficab', 'Portugal', 'Liga Portugal 2', 2, 'S.L. Benfica B', 'SLB', 57, 6000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'S.L. Benfica B', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('por-lp2-sportingcpb', 'Portugal', 'Liga Portugal 2', 2, 'Sporting CP B', 'SPO', 57, 6000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Sporting CP B', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('por-lp2-penafiel', 'Portugal', 'Liga Portugal 2', 2, 'Penafiel', 'PEN', 57, 6000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Penafiel', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('por-lp2-academica', 'Portugal', 'Liga Portugal 2', 2, 'Académica', 'ACA', 57, 6000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Académica', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('por-lp2-portimonense', 'Portugal', 'Liga Portugal 2', 2, 'Portimonense', 'POR', 57, 6000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Portimonense', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('por-lp2-tondela', 'Portugal', 'Liga Portugal 2', 2, 'Tondela', 'TON', 57, 6000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Tondela', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('por-lp2-farense', 'Portugal', 'Liga Portugal 2', 2, 'Farense', 'FAR', 57, 6000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Farense', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('por-lp2-udleiria', 'Portugal', 'Liga Portugal 2', 2, 'U.D. Leiria', 'UDL', 57, 6000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'U.D. Leiria', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('por-lp2-vizela', 'Portugal', 'Liga Portugal 2', 2, 'Vizela', 'VIZ', 57, 6000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Vizela', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('por-lp2-avs', 'Portugal', 'Liga Portugal 2', 2, 'AVS', 'AVS', 57, 6000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'AVS', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('por-lp2-leixoessc', 'Portugal', 'Liga Portugal 2', 2, 'Leixões S.C.', 'LEI', 57, 6000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Leixões S.C.', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('por-lp2-torreense', 'Portugal', 'Liga Portugal 2', 2, 'S.C.U. Torreense', 'SCU', 65, 17000000, 'Not listed', '#111827', '#0F766E', '#15803D', 'Continental Qualification', 'Continental participant', 'Torreense', 'Continental', 0, 'S.C.U. Torreense', 'med', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 5, 4, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('por-lp2-felgueiras', 'Portugal', 'Liga Portugal 2', 2, 'Felgueiras', 'FEL', 57, 6000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Felgueiras', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('por-lp2-portob', 'Portugal', 'Liga Portugal 2', 2, 'Porto B', 'POR', 57, 6000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Porto B', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('por-lp2-chaves', 'Portugal', 'Liga Portugal 2', 2, 'Chaves', 'CHA', 57, 6000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Chaves', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('por-lp2-amarante', 'Portugal', 'Liga Portugal 2', 2, 'Amarante', 'AMA', 57, 6000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Amarante', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('por-lp2-feirense', 'Portugal', 'Liga Portugal 2', 2, 'Feirense', 'FEI', 57, 6000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Feirense', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.');

UPDATE tb_league
SET uel = TRUE
WHERE id IN (
  'por-lp2-torreense'
);
