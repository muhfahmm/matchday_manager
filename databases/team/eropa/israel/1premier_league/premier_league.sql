﻿-- Israel - Israeli Premier League
-- Source: https://en.wikipedia.org/wiki/2026%E2%80%9327_Israeli_Premier_League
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
('isr-ilp-beitarjerusalem', 'Israel', 'Israeli Premier League', 1, 'Beitar Jerusalem', 'BJB', 62, 14000000, 'Not listed', '#DC2626', '#F8FAFC', '#7C3AED', 'Mid-table', 'Domestic league participant', 'Beitar Jerusalem', 'National', 0, 'Beitar Jerusalem', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'State Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('isr-ilp-bneisakhnin', 'Israel', 'Israeli Premier League', 1, 'Bnei Sakhnin', 'BSB', 62, 14000000, 'Not listed', '#7C3AED', '#DC2626', '#F8FAFC', 'Mid-table', 'Domestic league participant', 'Bnei Sakhnin', 'National', 0, 'Bnei Sakhnin', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'State Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('isr-ilp-hapoelbeersheva', 'Israel', 'Israeli Premier League', 1, 'Hapoel Be''er Sheva', 'HBES', 74, 26000000, 'Not listed', '#111827', '#0F766E', '#15803D', 'Mid-table', 'Domestic league participant', 'Hapoel Be''er Sheva', 'National', 0, 'Hapoel Be''er Sheva', 'low', 'med', 'Professional', 'Ambitious', 'Secure', 'Not listed', 4, 3, 'State Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('isr-ilp-hapoelhaifa', 'Israel', 'Israeli Premier League', 1, 'Hapoel Haifa', 'HHH', 62, 14000000, 'Not listed', '#38BDF8', '#C8102E', '#F97316', 'Mid-table', 'Domestic league participant', 'Hapoel Haifa', 'National', 0, 'Hapoel Haifa', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'State Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('isr-ilp-hapoeljerusalem', 'Israel', 'Israeli Premier League', 1, 'Hapoel Jerusalem', 'HJH', 62, 14000000, 'Not listed', '#DC2626', '#F8FAFC', '#7C3AED', 'Mid-table', 'Domestic league participant', 'Hapoel Jerusalem', 'National', 0, 'Hapoel Jerusalem', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'State Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('isr-ilp-hapoelpetahtikva', 'Israel', 'Israeli Premier League', 1, 'Hapoel Petah Tikva', 'HPT', 62, 14000000, 'Not listed', '#0F766E', '#15803D', '#111827', 'Mid-table', 'Domestic league participant', 'Hapoel Petah Tikva', 'National', 0, 'Hapoel Petah Tikva', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'State Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('isr-ilp-hapoelramatgan', 'Israel', 'Israeli Premier League', 1, 'Hapoel Ramat Gan', 'HRG', 62, 14000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Hapoel Ramat Gan', 'National', 0, 'Hapoel Ramat Gan', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'State Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('isr-ilp-hapoeltelaviv', 'Israel', 'Israeli Premier League', 1, 'Hapoel Tel Aviv', 'HTA', 62, 14000000, 'Not listed', '#7C3AED', '#DC2626', '#F8FAFC', 'Mid-table', 'Domestic league participant', 'Hapoel Tel Aviv', 'National', 0, 'Hapoel Tel Aviv', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'State Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('isr-ilp-ironikiryatshmona', 'Israel', 'Israeli Premier League', 1, 'Ironi Kiryat Shmona', 'IKS', 62, 14000000, 'Not listed', '#111827', '#0F766E', '#15803D', 'Mid-table', 'Domestic league participant', 'Ironi Kiryat Shmona', 'National', 0, 'Ironi Kiryat Shmona', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'State Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('isr-ilp-ironitiberias', 'Israel', 'Israeli Premier League', 1, 'Ironi Tiberias', 'ITI', 62, 14000000, 'Not listed', '#1D4ED8', '#FACC15', '#6B7280', 'Mid-table', 'Domestic league participant', 'Ironi Tiberias', 'National', 0, 'Ironi Tiberias', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'State Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('isr-ilp-maccabihaifa', 'Israel', 'Israeli Premier League', 1, 'Maccabi Haifa', 'MHM', 62, 14000000, 'Not listed', '#0F766E', '#15803D', '#111827', 'Mid-table', 'Domestic league participant', 'Maccabi Haifa', 'National', 0, 'Maccabi Haifa', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'State Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('isr-ilp-maccabinetanya', 'Israel', 'Israeli Premier League', 1, 'Maccabi Netanya', 'MNM', 62, 14000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Maccabi Netanya', 'National', 0, 'Maccabi Netanya', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'State Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('isr-ilp-maccabipetahtikva', 'Israel', 'Israeli Premier League', 1, 'Maccabi Petah Tikva', 'MPT', 62, 14000000, 'Not listed', '#111827', '#0F766E', '#15803D', 'Mid-table', 'Domestic league participant', 'Maccabi Petah Tikva', 'National', 0, 'Maccabi Petah Tikva', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'State Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.'),
('isr-ilp-maccabitelaviv', 'Israel', 'Israeli Premier League', 1, 'Maccabi Tel Aviv', 'MTA', 62, 14000000, 'Not listed', '#1D4ED8', '#FACC15', '#6B7280', 'Mid-table', 'Domestic league participant', 'Maccabi Tel Aviv', 'National', 0, 'Maccabi Tel Aviv', 'low', 'med', 'Professional', 'Ambitious', 'Okay', 'Not listed', 4, 3, 'State Cup', 'Not listed', 'Estimated gameplay profile; official values unavailable.');

UPDATE tb_league
SET uel = TRUE
WHERE id IN (
  'isr-ilp-hapoelbeersheva'
);
