USE db_matchday_manager;

-- User-provided Kategoria e Dyte clubs. Gameplay values are estimates; unverified venue data is left as Not listed.
INSERT IGNORE INTO tb_league
  (id, country, league, tier, club_name, shortname, ovr, transfer_budget,
   stadium_name, kit_home_style, kit_away_style, kit_third_style,
   board_expectation, prediction, based_city, reputation_label, founded,
   nickname, board_culture, supporter_culture, club_status, owner_status,
   finances, stadium_capacity, training_facilities, youth_facilities,
   cup_competitions, notable_rivals, transfer_policy)
VALUES
('alb-ked-gramshi', 'Albania', 'Kategoria e Dytë', 3, 'Gramshi', 'GRA', 52, 3500000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Gramsh', 'Regional', 0, 'Gramshi', 'low', 'med', 'Semi-Professional', 'Community', 'Okay', 'Not listed', 2, 2, 'Albanian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('alb-ked-vllazniab', 'Albania', 'Kategoria e Dytë', 3, 'Vllaznia B', 'VLB', 52, 3500000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Shkodër', 'Regional', 0, 'Vllaznia B', 'low', 'med', 'Semi-Professional', 'Community', 'Okay', 'Not listed', 2, 2, 'Albanian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('alb-ked-partizanib', 'Albania', 'Kategoria e Dytë', 3, 'Partizani B', 'PAB', 52, 3500000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Tirana', 'Regional', 0, 'Partizani B', 'low', 'med', 'Semi-Professional', 'Community', 'Okay', 'Not listed', 2, 2, 'Albanian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('alb-ked-lushnja', 'Albania', 'Kategoria e Dytë', 3, 'Lushnja', 'LUS', 52, 3500000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Lushnjë', 'Regional', 0, 'Lushnja', 'low', 'med', 'Semi-Professional', 'Community', 'Okay', 'Not listed', 2, 2, 'Albanian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('alb-ked-luzivogel2008', 'Albania', 'Kategoria e Dytë', 3, 'Luz i Vogël 2008', 'LUZ', 52, 3500000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Luz i Vogël', 'Regional', 0, 'Luz i Vogël 2008', 'low', 'med', 'Semi-Professional', 'Community', 'Okay', 'Not listed', 2, 2, 'Albanian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('alb-ked-erzeni', 'Albania', 'Kategoria e Dytë', 3, 'Erzeni', 'ERZ', 52, 3500000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Shijak', 'Regional', 0, 'Erzeni', 'low', 'med', 'Semi-Professional', 'Community', 'Okay', 'Not listed', 2, 2, 'Albanian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('alb-ked-terbuni', 'Albania', 'Kategoria e Dytë', 3, 'Tërbuni', 'TER', 52, 3500000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Pukë', 'Regional', 0, 'Tërbuni', 'low', 'med', 'Semi-Professional', 'Community', 'Okay', 'Not listed', 2, 2, 'Albanian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('alb-ked-basania', 'Albania', 'Kategoria e Dytë', 3, 'Basania', 'BAS', 52, 3500000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Bushat', 'Regional', 0, 'Basania', 'low', 'med', 'Semi-Professional', 'Community', 'Okay', 'Not listed', 2, 2, 'Albanian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.');
