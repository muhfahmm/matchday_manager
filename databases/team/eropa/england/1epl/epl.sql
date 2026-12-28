-- England - Premier League (EPL)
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
('eng-epl-ars', 'England', 'Premier League', 1, 'Arsenal', 'ARS', 85, 95000000, 'Emirates Stadium', '#EF0107', '#111827', '#1E3A8A', 'Title Challengers', 'Predicted to finish 2nd', 'London', 'Continental', 1886, 'The Gunners', 'high', 'high', 'Professional', 'Loves the club', 'Rich', '60,704 all-seater', 9, 9, 'FA Cup | Carabao Cup', 'Tottenham Hotspur, Chelsea', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-avl', 'England', 'Premier League', 1, 'Aston Villa', 'AVL', 81, 55000000, 'Villa Park', '#670E36', '#F8FAFC', '#18181B', 'Top half', 'Predicted to finish 6th', 'Birmingham', 'Continental', 1874, 'The Villans', 'med', 'med', 'Professional', 'Loves the club', 'Rich', '42,657 all-seater', 8, 8, 'FA Cup | Carabao Cup', 'Birmingham City, Wolves', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-bou', 'England', 'Premier League', 1, 'Bournemouth', 'BOU', 77, 35000000, 'Vitality Stadium', '#DA291C', '#F8FAFC', '#F472B6', 'Mid-table', 'Predicted to finish 11th', 'Bournemouth', 'National', 1899, 'The Cherries', 'med', 'med', 'Professional', 'Loves the club', 'Rich', '11,307 all-seater', 8, 8, 'FA Cup | Carabao Cup', 'Southampton', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-bre', 'England', 'Premier League', 1, 'Brentford', 'BRE', 78, 38000000, 'Gtech Community Stadium', '#E30613', '#F472B6', '#1D4ED8', 'Mid-table', 'Predicted to finish 12th', 'London', 'National', 1889, 'The Bees', 'med', 'med', 'Professional', 'Loves the club', 'Secure', '17,250 all-seater', 7, 7, 'FA Cup | Carabao Cup', 'Fulham, QPR', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-bha', 'England', 'Premier League', 1, 'Brighton & Hove Albion', 'BHA', 80, 48000000, 'Amex Stadium', '#0057B8', '#FACC15', '#0F766E', 'Mid-table', 'Predicted to finish 9th', 'Brighton', 'National', 1901, 'The Seagulls', 'med', 'med', 'Professional', 'Loves the club', 'Rich', '31,876 all-seater', 9, 9, 'FA Cup | Carabao Cup', 'Crystal Palace', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-che', 'England', 'Premier League', 1, 'Chelsea', 'CHE', 83, 90000000, 'Stamford Bridge', '#034694', '#E5E7EB', '#111827', 'UEL Qualification', 'Predicted to finish 4th', 'London', 'Continental', 1905, 'The Blues', 'high', 'high', 'Professional', 'Ambitious', 'Rich', '40,341 all-seater', 9, 9, 'FA Cup | Carabao Cup', 'Arsenal, Tottenham Hotspur', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-cov', 'England', 'Premier League', 1, 'Coventry City', 'COV', 74, 20000000, 'Coventry Building Society Arena', '#38BDF8', '#0F172A', '#F8FAFC', 'Relegation Battlers', 'Predicted to finish 18th', 'Coventry', 'National', 1883, 'The Sky Blues', 'low', 'low', 'Professional', 'Enjoying life at the club', 'Okay', '32,609 all-seater', 6, 6, 'FA Cup | Carabao Cup', 'Aston Villa, Leicester', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-cry', 'England', 'Premier League', 1, 'Crystal Palace', 'CRY', 78, 40000000, 'Selhurst Park', '#1B458F', '#FACC15', '#F8FAFC', 'Mid-table', 'Predicted to finish 13th', 'London', 'National', 1905, 'The Eagles', 'med', 'med', 'Professional', 'Loves the club', 'Secure', '25,486 all-seater', 7, 8, 'FA Cup | Carabao Cup', 'Brighton & Hove Albion', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-eve', 'England', 'Premier League', 1, 'Everton', 'EVE', 77, 32000000, 'Goodison Park', '#003399', '#18181B', '#374151', 'Mid-table', 'Predicted to finish 14th', 'Liverpool', 'National', 1878, 'The Toffees', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '39,414 all-seater', 8, 8, 'FA Cup | Carabao Cup', 'Liverpool', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-ful', 'England', 'Premier League', 1, 'Fulham', 'FUL', 78, 42000000, 'Craven Cottage', '#F8FAFC', '#DC2626', '#18181B', 'Mid-table', 'Predicted to finish 10th', 'London', 'National', 1879, 'The Cottagers', 'med', 'med', 'Professional', 'Loves the club', 'Secure', '25,700 all-seater', 7, 8, 'FA Cup | Carabao Cup', 'Chelsea, Brentford', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-hul', 'England', 'Premier League', 1, 'Hull City', 'HUL', 73, 18000000, 'MKM Stadium', '#F59E0B', '#F8FAFC', '#18181B', 'Relegation Battlers', 'Predicted to finish 20th', 'Kingston upon Hull', 'National', 1904, 'The Tigers', 'low', 'low', 'Professional', 'Ambitious', 'Okay', '25,586 all-seater', 6, 6, 'FA Cup | Carabao Cup', 'Leeds United', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-ips', 'England', 'Premier League', 1, 'Ipswich Town', 'IPS', 74, 25000000, 'Portman Road', '#0044A9', '#7F1D1D', '#18181B', 'Relegation Battlers', 'Predicted to finish 17th', 'Ipswich', 'National', 1878, 'The Tractor Boys', 'low', 'low', 'Professional', 'Loves the club', 'Secure', '29,673 all-seater', 7, 6, 'FA Cup | Carabao Cup', 'Norwich City', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-lee', 'England', 'Premier League', 1, 'Leeds United', 'LEE', 77, 35000000, 'Elland Road', '#F8FAFC', '#FACC15', '#064E3B', 'Relegation Battlers', 'Predicted to finish 16th', 'Leeds', 'National', 1919, 'The Peacocks', 'low', 'low', 'Professional', 'Ambitious', 'Secure', '37,608 all-seater', 7, 8, 'FA Cup | Carabao Cup', 'Manchester United, Chelsea', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-liv', 'England', 'Premier League', 1, 'Liverpool', 'LIV', 86, 95000000, 'Anfield', '#C8102E', '#1E293B', '#F8FAFC', 'Title Challengers', 'Predicted to finish 3rd', 'Liverpool', 'Worldwide', 1892, 'The Reds', 'high', 'high', 'Professional', 'Loves the club', 'Rich', '61,276 all-seater', 10, 9, 'FA Cup | Carabao Cup', 'Manchester United, Everton', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-mci', 'England', 'Premier League', 1, 'Manchester City', 'MCI', 87, 130000000, 'Etihad Stadium', '#6CABDD', '#1E3A8A', '#7F1D1D', 'Title Challengers', 'Predicted to finish 1st', 'Manchester', 'Worldwide', 1880, 'The Citizens', 'high', 'high', 'Professional', 'Loves the club', 'Rich', '53,400 all-seater', 10, 10, 'FA Cup | Carabao Cup', 'Manchester United, Liverpool', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-mun', 'England', 'Premier League', 1, 'Manchester United', 'MUN', 83, 85000000, 'Old Trafford', '#DA291C', '#1E3A8A', '#F8FAFC', 'UEL Qualification', 'Predicted to finish 5th', 'Manchester', 'Worldwide', 1878, 'The Red Devils', 'high', 'high', 'Professional', 'Ambitious', 'Rich', '74,310 all-seater', 9, 10, 'FA Cup | Carabao Cup', 'Liverpool, Manchester City', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-new', 'England', 'Premier League', 1, 'Newcastle United', 'NEW', 82, 75000000, 'St James'' Park', '#18181B', '#7F1D1D', '#15803D', 'UEL Qualification', 'Predicted to finish 7th', 'Newcastle upon Tyne', 'Continental', 1892, 'The Magpies', 'med', 'med', 'Professional', 'Ambitious', 'Rich', '52,257 all-seater', 8, 8, 'FA Cup | Carabao Cup', 'Sunderland', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-nfo', 'England', 'Premier League', 1, 'Nottingham Forest', 'NFO', 78, 40000000, 'City Ground', '#DD0000', '#F8FAFC', '#1E3A8A', 'Mid-table', 'Predicted to finish 15th', 'Nottingham', 'National', 1865, 'The Tricky Trees', 'med', 'med', 'Professional', 'Ambitious', 'Secure', '30,404 all-seater', 7, 8, 'FA Cup | Carabao Cup', 'Derby County', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-sun', 'England', 'Premier League', 1, 'Sunderland', 'SUN', 74, 22000000, 'Stadium of Light', '#DC2626', '#0F172A', '#FACC15', 'Relegation Battlers', 'Predicted to finish 19th', 'Sunderland', 'National', 1879, 'The Black Cats', 'low', 'low', 'Professional', 'Loves the club', 'Secure', '49,000 all-seater', 7, 8, 'FA Cup | Carabao Cup', 'Newcastle United', 'The club has been allocated a maximum of 4 ESC slots for this season.'),
('eng-epl-tot', 'England', 'Premier League', 1, 'Tottenham Hotspur', 'TOT', 82, 75000000, 'Tottenham Hotspur Stadium', '#F8FAFC', '#38BDF8', '#D6D3D1', 'Top half', 'Predicted to finish 8th', 'London', 'Continental', 1882, 'Spurs', 'high', 'high', 'Professional', 'Ambitious', 'Rich', '62,850 all-seater', 9, 9, 'FA Cup | Carabao Cup', 'Arsenal, Chelsea', 'The club has been allocated a maximum of 4 ESC slots for this season.');

UPDATE tb_league
SET ucl = TRUE
WHERE id IN (
  'eng-epl-avl',
  'eng-epl-ars',
  'eng-epl-mci',
  'eng-epl-mun',
  'eng-epl-liv'
);

UPDATE tb_league
SET uel = TRUE
WHERE id IN (
  'eng-epl-cry',
  'eng-epl-bou',
  'eng-epl-sun'
);

UPDATE tb_league
SET uecl = TRUE
WHERE id IN (
  'eng-epl-bha'
);
