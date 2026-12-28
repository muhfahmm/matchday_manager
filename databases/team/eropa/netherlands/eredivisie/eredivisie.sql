-- Netherlands - Eredivisie
-- Participant set: 2026–27 Eredivisie
-- Source: https://en.wikipedia.org/wiki/2026%E2%80%9327_Eredivisie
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
('ned-ered-adodenhaag', 'Netherlands', 'Eredivisie', 1, 'ADO Den Haag', 'ADO', 72, 33000000, 'Eerste Divisie', '#C8102E', '#15803D', '#F97316', 'Continental Qualification', 'Predicted to finish around 6th', 'ADO Den Haag', 'National', 0, 'ADO Den Haag', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '15,000 all-seater', 6, 5, 'KNVB Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ned-ered-ajax', 'Netherlands', 'Eredivisie', 1, 'Ajax', 'AJA', 83, 49500000, 'Johan Cruyff Arena', '#1D4ED8', '#F8FAFC', '#0F766E', 'Title Challengers', 'Predicted to finish around 2nd', 'Ajax', 'Continental', 0, 'Ajax', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '55,865 all-seater', 8, 7, 'KNVB Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ned-ered-az', 'Netherlands', 'Eredivisie', 1, 'AZ', 'AZ', 77, 40500000, 'AFAS Stadion', '#FACC15', '#7C3AED', '#6B7280', 'Continental Qualification', 'Predicted to finish around 4th', 'AZ', 'National', 0, 'AZ', 'high', 'med', 'Professional', 'Ambitious', 'Secure', '19,478 all-seater', 7, 6, 'KNVB Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ned-ered-cambuur', 'Netherlands', 'Eredivisie', 1, 'Cambuur', 'CAM', 72, 33000000, 'Eerste Divisie', '#111827', '#F97316', '#38BDF8', 'Top half', 'Predicted to finish around 7th', 'Cambuur', 'National', 0, 'Cambuur', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '15,000 all-seater', 6, 5, 'KNVB Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ned-ered-excelsior', 'Netherlands', 'Eredivisie', 1, 'Excelsior', 'EXC', 70, 30000000, 'Van Donge & De Roo Stadion', '#15803D', '#0F766E', '#DC2626', 'Top half', 'Predicted to finish around 10th', 'Excelsior', 'National', 0, 'Excelsior', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '4,500 all-seater', 6, 5, 'KNVB Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ned-ered-feyenoord', 'Netherlands', 'Eredivisie', 1, 'Feyenoord', 'FEY', 83, 49500000, 'De Kuip', '#F8FAFC', '#6B7280', '#C8102E', 'Continental Qualification', 'Predicted to finish around 3rd', 'Feyenoord', 'Continental', 0, 'Feyenoord', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '47,500 all-seater', 8, 7, 'KNVB Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ned-ered-fortunasittard', 'Netherlands', 'Eredivisie', 1, 'Fortuna Sittard', 'FOR', 71, 31500000, 'Fortuna Sittard Stadion', '#7C3AED', '#38BDF8', '#1D4ED8', 'Top half', 'Predicted to finish around 9th', 'Fortuna Sittard', 'National', 0, 'Fortuna Sittard', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '12,000 all-seater', 6, 5, 'KNVB Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ned-ered-goaheadeagles', 'Netherlands', 'Eredivisie', 1, 'Go Ahead Eagles', 'GOA', 69, 28500000, 'De Adelaarshorst', '#F97316', '#DC2626', '#FACC15', 'Mid-table', 'Predicted to finish around 13th', 'Go Ahead Eagles', 'Regional', 0, 'Go Ahead Eagles', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '10,000 all-seater', 5, 4, 'KNVB Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ned-ered-groningen', 'Netherlands', 'Eredivisie', 1, 'Groningen', 'GRO', 68, 27000000, 'Euroborg', '#0F766E', '#C8102E', '#111827', 'Mid-table', 'Predicted to finish around 15th', 'Groningen', 'Regional', 0, 'Groningen', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '22,550 all-seater', 5, 4, 'KNVB Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ned-ered-heerenveen', 'Netherlands', 'Eredivisie', 1, 'Heerenveen', 'HEE', 72, 33000000, 'Abe Lenstra Stadion', '#6B7280', '#1D4ED8', '#15803D', 'Top half', 'Predicted to finish around 8th', 'Heerenveen', 'National', 0, 'Heerenveen', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '26,100 all-seater', 6, 5, 'KNVB Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ned-ered-nec', 'Netherlands', 'Eredivisie', 1, 'N.E.C.', 'NEC', 70, 30000000, 'Goffertstadion', '#38BDF8', '#FACC15', '#F8FAFC', 'Mid-table', 'Predicted to finish around 11th', 'N.E.C.', 'National', 0, 'N.E.C.', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '12,650 all-seater', 6, 5, 'KNVB Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ned-ered-peczwolle', 'Netherlands', 'Eredivisie', 1, 'PEC Zwolle', 'PEC', 68, 27000000, 'MAC³PARK stadion', '#DC2626', '#111827', '#7C3AED', 'Avoid relegation', 'Predicted to finish around 16th', 'PEC Zwolle', 'Regional', 0, 'PEC Zwolle', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '14,000 all-seater', 5, 4, 'KNVB Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ned-ered-psv', 'Netherlands', 'Eredivisie', 1, 'PSV', 'PSV', 84, 51000000, 'Philips Stadion', '#C8102E', '#15803D', '#F97316', 'Title Challengers', 'Predicted to finish around 1st', 'PSV', 'Continental', 0, 'PSV', 'high', 'med', 'Professional', 'Ambitious', 'Rich', '35,000 all-seater', 8, 7, 'KNVB Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ned-ered-spartarotterdam', 'Netherlands', 'Eredivisie', 1, 'Sparta Rotterdam', 'SPA', 70, 30000000, 'Sparta Stadion', '#1D4ED8', '#F8FAFC', '#0F766E', 'Mid-table', 'Predicted to finish around 12th', 'Sparta Rotterdam', 'National', 0, 'Sparta Rotterdam', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '11,026 all-seater', 6, 5, 'KNVB Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ned-ered-telstar', 'Netherlands', 'Eredivisie', 1, 'Telstar', 'TEL', 68, 27000000, 'BUKO Stadion', '#FACC15', '#7C3AED', '#6B7280', 'Avoid relegation', 'Predicted to finish around 17th', 'Telstar', 'Regional', 0, 'Telstar', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '5,338 all-seater', 5, 4, 'KNVB Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ned-ered-twente', 'Netherlands', 'Eredivisie', 1, 'Twente', 'TWE', 77, 40500000, 'De Grolsch Veste', '#111827', '#F97316', '#38BDF8', 'Continental Qualification', 'Predicted to finish around 5th', 'Twente', 'National', 0, 'Twente', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '30,205 all-seater', 7, 6, 'KNVB Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ned-ered-utrecht', 'Netherlands', 'Eredivisie', 1, 'Utrecht', 'UTR', 68, 27000000, 'Stadion Galgenwaard', '#15803D', '#0F766E', '#DC2626', 'Avoid relegation', 'Predicted to finish around 18th', 'Utrecht', 'Regional', 0, 'Utrecht', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '23,750 all-seater', 5, 4, 'KNVB Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('ned-ered-willemii', 'Netherlands', 'Eredivisie', 1, 'Willem II', 'WIL', 69, 28500000, 'Eerste Divisie', '#F8FAFC', '#6B7280', '#C8102E', 'Mid-table', 'Predicted to finish around 14th', 'Willem II', 'Regional', 0, 'Willem II', 'low', 'med', 'Professional', 'Ambitious', 'Secure', '15,220 all-seater', 5, 4, 'KNVB Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.');

UPDATE tb_league
SET ucl = TRUE
WHERE id IN (
  'ned-ered-psv',
  'ned-ered-feyenoord'
);

UPDATE tb_league
SET uel = TRUE
WHERE id IN (
  'ned-ered-az',
  'ned-ered-nec'
);

UPDATE tb_league
SET uecl = TRUE
WHERE id IN (
  'ned-ered-ajax',
  'ned-ered-twente'
);
