-- Slovakia - Slovak First Football League
-- Participant set: 2026–27 Slovak First Football League
-- Source: https://en.wikipedia.org/wiki/2026%E2%80%9327_Slovak_First_Football_League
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
('svk-sf-dacdunajskastreda', 'Slovakia', 'Slovak First Football League', 1, 'DAC Dunajská Streda', 'DAC', 60, 15000000, 'DAC Aréna', '#C8102E', '#15803D', '#F97316', 'Top half', 'Predicted to finish around 9th', 'DAC Dunajská Streda', 'Regional', 0, 'DAC Dunajská Streda', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '1,904 all-seater', 4, 3, 'Slovak Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('svk-sf-duklabanskabystrica', 'Slovakia', 'Slovak First Football League', 1, 'Dukla Banská Bystrica', 'DUK', 64, 21000000, 'Národný Atletický Štadión', '#1D4ED8', '#F8FAFC', '#0F766E', 'Continental Qualification', 'Predicted to finish around 3rd', 'Dukla Banská Bystrica', 'Regional', 0, 'Dukla Banská Bystrica', 'high', 'med', 'Professional', 'Ambitious', 'Okay', '7,831 all-seater', 4, 3, 'Slovak Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('svk-sf-komarno', 'Slovakia', 'Slovak First Football League', 1, 'Komárno', 'KOM', 60, 15000000, 'Mestský štadión Komárno', '#FACC15', '#7C3AED', '#6B7280', 'Top half', 'Predicted to finish around 10th', 'Komárno', 'Regional', 0, 'Komárno', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '5,500 all-seater', 4, 3, 'Slovak Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('svk-sf-kosice', 'Slovakia', 'Slovak First Football League', 1, 'Košice', 'KOS', 64, 21000000, 'Košická futbalová aréna', '#111827', '#F97316', '#38BDF8', 'Continental Qualification', 'Predicted to finish around 4th', 'Košice', 'Regional', 0, 'Košice', 'high', 'med', 'Professional', 'Ambitious', 'Okay', '12,555 all-seater', 4, 3, 'Slovak Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('svk-sf-podbrezova', 'Slovakia', 'Slovak First Football League', 1, 'Podbrezová', 'POD', 60, 15000000, 'ZELPO Aréna', '#15803D', '#0F766E', '#DC2626', 'Avoid relegation', 'Predicted to finish around 11th', 'Podbrezová', 'Regional', 0, 'Podbrezová', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '4,061 all-seater', 4, 3, 'Slovak Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('svk-sf-ruzomberok', 'Slovakia', 'Slovak First Football League', 1, 'Ružomberok', 'RUZ', 62, 18000000, 'Štadión pod Čebraťom', '#F8FAFC', '#6B7280', '#C8102E', 'Continental Qualification', 'Predicted to finish around 6th', 'Ružomberok', 'Regional', 0, 'Ružomberok', 'med', 'med', 'Professional', 'Ambitious', 'Okay', '4,876 all-seater', 4, 3, 'Slovak Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('svk-sf-skalica', 'Slovakia', 'Slovak First Football League', 1, 'Skalica', 'SKA', 61, 16500000, 'Mestský štadión Skalica', '#7C3AED', '#38BDF8', '#1D4ED8', 'Top half', 'Predicted to finish around 7th', 'Skalica', 'Regional', 0, 'Skalica', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '2,494 all-seater', 4, 3, 'Slovak Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('svk-sf-slovanbratislava', 'Slovakia', 'Slovak First Football League', 1, 'Slovan Bratislava', 'SLO', 74, 36000000, 'Tehelné pole', '#F97316', '#DC2626', '#FACC15', 'Title Challengers', 'Predicted to finish around 1st', 'Slovan Bratislava', 'National', 0, 'Slovan Bratislava', 'high', 'med', 'Professional', 'Ambitious', 'Secure', '22,500 all-seater', 6, 5, 'Slovak Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('svk-sf-spartaktrnava', 'Slovakia', 'Slovak First Football League', 1, 'Spartak Trnava', 'SPA', 71, 31500000, 'Anton Malatinský Stadium', '#0F766E', '#C8102E', '#111827', 'Title Challengers', 'Predicted to finish around 2nd', 'Spartak Trnava', 'National', 0, 'Spartak Trnava', 'high', 'med', 'Professional', 'Ambitious', 'Secure', '19,000 all-seater', 6, 5, 'Slovak Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('svk-sf-trencin', 'Slovakia', 'Slovak First Football League', 1, 'Trenčín', 'TRE', 60, 15000000, 'Štadión Sihoť', '#6B7280', '#1D4ED8', '#15803D', 'Avoid relegation', 'Predicted to finish around 12th', 'Trenčín', 'Regional', 0, 'Trenčín', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '10,000 all-seater', 4, 3, 'Slovak Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('svk-sf-zemplinmichalovce', 'Slovakia', 'Slovak First Football League', 1, 'Zemplín Michalovce', 'ZEM', 63, 19500000, 'Mestský futbalový štadión', '#38BDF8', '#FACC15', '#F8FAFC', 'Continental Qualification', 'Predicted to finish around 5th', 'Zemplín Michalovce', 'Regional', 0, 'Zemplín Michalovce', 'med', 'med', 'Professional', 'Ambitious', 'Okay', '4,400 all-seater', 4, 3, 'Slovak Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('svk-sf-zilina', 'Slovakia', 'Slovak First Football League', 1, 'Žilina', 'ZIL', 61, 16500000, 'Štadión pod Dubňom', '#DC2626', '#111827', '#7C3AED', 'Top half', 'Predicted to finish around 8th', 'Žilina', 'Regional', 0, 'Žilina', 'low', 'med', 'Professional', 'Ambitious', 'Okay', '10,897 all-seater', 4, 3, 'Slovak Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.');

UPDATE tb_league
SET ucl = TRUE
WHERE id IN (
  'svk-sf-slovanbratislava'
);
