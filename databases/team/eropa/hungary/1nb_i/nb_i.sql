﻿-- Hungary - Nemzeti Bajnokság I
-- Source: https://en.wikipedia.org/wiki/2026%E2%80%9327_Nemzeti_Bajnoks%C3%A1g_I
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
('hun-nbi-debrecen', 'Hungary', 'Nemzeti Bajnokság I', 1, 'Debrecen', 'DDE', 62, 14000000, 'Not listed', '#F8FAFC', '#7C3AED', '#DC2626', 'Mid-table', 'Domestic league participant', 'Debrecen', 'National', 0, 'Debrecen', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Magyar Kupa', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('hun-nbi-etogyor', 'Hungary', 'Nemzeti Bajnokság I', 1, 'ETO Győr', 'EGE', 62, 14000000, 'Not listed', '#15803D', '#111827', '#0F766E', 'Mid-table', 'Domestic league participant', 'ETO Győr', 'National', 0, 'ETO Győr', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Magyar Kupa', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('hun-nbi-ferencvaros', 'Hungary', 'Nemzeti Bajnokság I', 1, 'Ferencváros', 'FFE', 78, 30000000, 'Not listed', '#1D4ED8', '#FACC15', '#6B7280', 'Mid-table', 'Domestic league participant', 'Ferencváros', 'National', 0, 'Ferencváros', 'low', 'med', 'Professional', 'Ambitious', 'Secure', 'Not listed', 4, 3, 'Magyar Kupa', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('hun-nbi-kispesthonved', 'Hungary', 'Nemzeti Bajnokság I', 1, 'Kispest-Honvéd', 'KHK', 62, 14000000, 'Not listed', '#DC2626', '#F8FAFC', '#7C3AED', 'Mid-table', 'Domestic league participant', 'Kispest-Honvéd', 'National', 0, 'Kispest-Honvéd', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Magyar Kupa', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('hun-nbi-kisvarda', 'Hungary', 'Nemzeti Bajnokság I', 1, 'Kisvárda', 'KKI', 62, 14000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Kisvárda', 'National', 0, 'Kisvárda', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Magyar Kupa', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('hun-nbi-mtk', 'Hungary', 'Nemzeti Bajnokság I', 1, 'MTK', 'MMT', 62, 14000000, 'Not listed', '#7C3AED', '#DC2626', '#F8FAFC', 'Mid-table', 'Domestic league participant', 'MTK', 'National', 0, 'MTK', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Magyar Kupa', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('hun-nbi-nyiregyhaza', 'Hungary', 'Nemzeti Bajnokság I', 1, 'Nyíregyháza', 'NNY', 62, 14000000, 'Not listed', '#C8102E', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Nyíregyháza', 'National', 0, 'Nyíregyháza', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Magyar Kupa', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('hun-nbi-paks', 'Hungary', 'Nemzeti Bajnokság I', 1, 'Paks', 'PPA', 62, 14000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Paks', 'National', 0, 'Paks', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Magyar Kupa', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('hun-nbi-puskasakademia', 'Hungary', 'Nemzeti Bajnokság I', 1, 'Puskás Akadémia', 'PAP', 62, 14000000, 'Not listed', '#FACC15', '#6B7280', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Puskás Akadémia', 'National', 0, 'Puskás Akadémia', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Magyar Kupa', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('hun-nbi-ujpest', 'Hungary', 'Nemzeti Bajnokság I', 1, 'Újpest', 'UÚJ', 62, 14000000, 'Not listed', '#7C3AED', '#DC2626', '#F8FAFC', 'Mid-table', 'Domestic league participant', 'Újpest', 'National', 0, 'Újpest', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Magyar Kupa', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('hun-nbi-vasas', 'Hungary', 'Nemzeti Bajnokság I', 1, 'Vasas', 'VVA', 62, 14000000, 'Not listed', '#0F766E', '#15803D', '#111827', 'Mid-table', 'Domestic league participant', 'Vasas', 'National', 0, 'Vasas', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Magyar Kupa', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('hun-nbi-zalaegerszeg', 'Hungary', 'Nemzeti Bajnokság I', 1, 'Zalaegerszeg', 'ZZA', 62, 14000000, 'Not listed', '#7C3AED', '#DC2626', '#F8FAFC', 'Mid-table', 'Domestic league participant', 'Zalaegerszeg', 'National', 0, 'Zalaegerszeg', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'Magyar Kupa', 'Not listed', 'Estimated gameplay profile; official values unavailable.');

UPDATE tb_league
SET uel = TRUE
WHERE id IN (
  'hun-nbi-ferencvaros'
);
