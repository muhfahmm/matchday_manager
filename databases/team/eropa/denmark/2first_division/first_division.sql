-- Denmark - Danish 1st Division
-- Source: roster transcribed from user-provided screenshots.
-- Gameplay ratings and venue details are estimates or marked unavailable.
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

-- Denmark - Danish 1st Division (tier 2)
INSERT IGNORE INTO tb_league
  (id, country, league, tier, club_name, shortname, ovr, transfer_budget, stadium_name, kit_home_style, kit_away_style, kit_third_style, board_expectation, prediction, based_city, reputation_label, founded, nickname, board_culture, supporter_culture, club_status, owner_status, finances, stadium_capacity, training_facilities, youth_facilities, cup_competitions, notable_rivals, transfer_policy)
VALUES
('den-1d-hvidovre', 'Denmark', 'Danish 1st Division', 2, 'Hvidovre', 'HVI', 57, 6000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Hvidovre', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('den-1d-vejleboldklub', 'Denmark', 'Danish 1st Division', 2, 'Vejle Boldklub', 'VEJ', 57, 6000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Vejle Boldklub', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('den-1d-fcfredericia', 'Denmark', 'Danish 1st Division', 2, 'FC Fredericia', 'FCF', 57, 6000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'FC Fredericia', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('den-1d-akademiskboldklub', 'Denmark', 'Danish 1st Division', 2, 'Akademisk Boldklub', 'AKA', 57, 6000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Akademisk Boldklub', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('den-1d-aab', 'Denmark', 'Danish 1st Division', 2, 'AaB', 'AAB', 57, 6000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'AaB', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('den-1d-aarhusfremad', 'Denmark', 'Danish 1st Division', 2, 'Aarhus Fremad', 'AAR', 57, 6000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Aarhus Fremad', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('den-1d-koldingif', 'Denmark', 'Danish 1st Division', 2, 'Kolding IF', 'KOL', 57, 6000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Kolding IF', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('den-1d-hillerod', 'Denmark', 'Danish 1st Division', 2, 'Hillerød', 'HIL', 57, 6000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Hillerød', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('den-1d-esbjerg', 'Denmark', 'Danish 1st Division', 2, 'Esbjerg', 'ESB', 57, 6000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Esbjerg', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('den-1d-hobro', 'Denmark', 'Danish 1st Division', 2, 'Hobro', 'HOB', 57, 6000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Hobro', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('den-1d-hbkoge', 'Denmark', 'Danish 1st Division', 2, 'HB Køge', 'HBK', 57, 6000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'HB Køge', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('den-1d-vendsysselff', 'Denmark', 'Danish 1st Division', 2, 'Vendsyssel FF', 'VEN', 57, 6000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Vendsyssel FF', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.');
