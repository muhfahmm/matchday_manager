USE db_matchday_manager;

UPDATE tb_league
SET
  club_name = CASE id
    WHEN 'and-pd-atleticclubdescaldes' THEN 'AC Escaldes'
    WHEN 'and-pd-casadeportugal' THEN 'CDP'
    WHEN 'and-pd-interclubdescaldes' THEN 'Inter'
    WHEN 'and-pd-penyaencarnada' THEN 'Penya Encarnada d''Andorra'
    WHEN 'and-pd-fcrangers' THEN 'Rànger''s'
    WHEN 'and-pd-fcsantacoloma' THEN 'Santa Coloma'
    WHEN 'and-pd-sportingclubdescaldes' THEN 'Escaldes'
    ELSE club_name
  END,
  shortname = CASE id
    WHEN 'and-pd-atleticclubdescaldes' THEN 'ACE'
    WHEN 'and-pd-casadeportugal' THEN 'CDP'
    WHEN 'and-pd-interclubdescaldes' THEN 'INT'
    WHEN 'and-pd-penyaencarnada' THEN 'PEA'
    WHEN 'and-pd-fcrangers' THEN 'RAN'
    WHEN 'and-pd-fcsantacoloma' THEN 'SCO'
    WHEN 'and-pd-sportingclubdescaldes' THEN 'ESC'
    ELSE shortname
  END,
  nickname = CASE id
    WHEN 'and-pd-atleticclubdescaldes' THEN 'AC Escaldes'
    WHEN 'and-pd-casadeportugal' THEN 'CDP'
    WHEN 'and-pd-interclubdescaldes' THEN 'Inter'
    WHEN 'and-pd-penyaencarnada' THEN 'Penya Encarnada d''Andorra'
    WHEN 'and-pd-fcrangers' THEN 'Rànger''s'
    WHEN 'and-pd-fcsantacoloma' THEN 'Santa Coloma'
    WHEN 'and-pd-sportingclubdescaldes' THEN 'Escaldes'
    ELSE nickname
  END,
  based_city = CASE id
    WHEN 'and-pd-atleticclubdescaldes' THEN 'Escaldes'
    WHEN 'and-pd-casadeportugal' THEN 'Not listed'
    WHEN 'and-pd-interclubdescaldes' THEN 'Escaldes'
    WHEN 'and-pd-penyaencarnada' THEN 'Not listed'
    WHEN 'and-pd-fcrangers' THEN 'Not listed'
    WHEN 'and-pd-fcsantacoloma' THEN 'Santa Coloma'
    WHEN 'and-pd-sportingclubdescaldes' THEN 'Escaldes'
    ELSE based_city
  END
WHERE id IN (
  'and-pd-atleticclubdescaldes',
  'and-pd-casadeportugal',
  'and-pd-interclubdescaldes',
  'and-pd-penyaencarnada',
  'and-pd-fcrangers',
  'and-pd-fcsantacoloma',
  'and-pd-sportingclubdescaldes'
);

INSERT IGNORE INTO tb_league
  (id, country, league, tier, club_name, shortname, ovr, transfer_budget,
   stadium_name, kit_home_style, kit_away_style, kit_third_style,
   board_expectation, prediction, based_city, reputation_label, founded,
   nickname, board_culture, supporter_culture, club_status, owner_status,
   finances, stadium_capacity, training_facilities, youth_facilities,
   cup_competitions, notable_rivals, transfer_policy)
VALUES
('and-sd-lamassana', 'Andorra', 'Segona Divisió', 2, 'La Massana', 'LMA', 56, 6000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'La Massana', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Copa Constitució', 'Not listed', 'Gameplay profile values are estimates; venue data is not listed.'),
('and-sd-pirineus', 'Andorra', 'Segona Divisió', 2, 'Pirineus', 'PIR', 56, 6000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Pirineus', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Copa Constitució', 'Not listed', 'Gameplay profile values are estimates; venue data is not listed.'),
('and-sd-santjulia', 'Andorra', 'Segona Divisió', 2, 'Sant Julià', 'SJU', 56, 6000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Sant Julià', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Copa Constitució', 'Not listed', 'Gameplay profile values are estimates; venue data is not listed.'),
('and-sd-uecoloma', 'Andorra', 'Segona Divisió', 2, 'UE Coloma', 'UEC', 56, 6000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'UE Coloma', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Copa Constitució', 'Not listed', 'Gameplay profile values are estimates; venue data is not listed.'),
('and-sd-cityescaldes', 'Andorra', 'Segona Divisió', 2, 'City Escaldes', 'CIE', 56, 6000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'City Escaldes', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Copa Constitució', 'Not listed', 'Gameplay profile values are estimates; venue data is not listed.'),
('and-sd-santacolomab', 'Andorra', 'Segona Divisió', 2, 'Santa Coloma B', 'SCB', 56, 6000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Santa Coloma B', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Copa Constitució', 'Not listed', 'Gameplay profile values are estimates; venue data is not listed.'),
('and-sd-atleticamerica', 'Andorra', 'Segona Divisió', 2, 'CF Atlètic Amèrica', 'CAA', 56, 6000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'CF Atlètic Amèrica', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Copa Constitució', 'Not listed', 'Gameplay profile values are estimates; venue data is not listed.');
