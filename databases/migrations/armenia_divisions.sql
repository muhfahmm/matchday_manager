USE db_matchday_manager;

UPDATE tb_league
SET
  club_name = CASE id
    WHEN 'arm-apl-araratyerevan' THEN 'FC Ararat Yerevan'
    WHEN 'arm-apl-bkma' THEN 'BKMA Yerevan'
    WHEN 'arm-apl-noah' THEN 'FC Noah'
    WHEN 'arm-apl-syunik' THEN 'FC Syunik'
    WHEN 'arm-apl-van' THEN 'FC Van'
    ELSE club_name
  END,
  shortname = CASE id
    WHEN 'arm-apl-araratyerevan' THEN 'ARY'
    WHEN 'arm-apl-bkma' THEN 'BKY'
    WHEN 'arm-apl-noah' THEN 'FNO'
    WHEN 'arm-apl-syunik' THEN 'FSY'
    WHEN 'arm-apl-van' THEN 'FVA'
    ELSE shortname
  END,
  nickname = CASE id
    WHEN 'arm-apl-araratyerevan' THEN 'FC Ararat Yerevan'
    WHEN 'arm-apl-bkma' THEN 'BKMA Yerevan'
    WHEN 'arm-apl-noah' THEN 'FC Noah'
    WHEN 'arm-apl-syunik' THEN 'FC Syunik'
    WHEN 'arm-apl-van' THEN 'FC Van'
    ELSE nickname
  END
WHERE id IN (
  'arm-apl-araratyerevan',
  'arm-apl-bkma',
  'arm-apl-noah',
  'arm-apl-syunik',
  'arm-apl-van'
);

INSERT IGNORE INTO tb_league
  (id, country, league, tier, club_name, shortname, ovr, transfer_budget,
   stadium_name, kit_home_style, kit_away_style, kit_third_style,
   board_expectation, prediction, based_city, reputation_label, founded,
   nickname, board_culture, supporter_culture, club_status, owner_status,
   finances, stadium_capacity, training_facilities, youth_facilities,
   cup_competitions, notable_rivals, transfer_policy)
VALUES
('arm-afl-olympiayerevan', 'Armenia', 'Armenian First League', 2, 'Olympia Yerevan', 'OLY', 56, 6000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Yerevan', 'Regional', 0, 'Olympia Yerevan', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Armenian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('arm-afl-bkma2', 'Armenia', 'Armenian First League', 2, 'BKMA 2', 'BK2', 56, 6000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Yerevan', 'Regional', 0, 'BKMA 2', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Armenian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('arm-afl-bentonit', 'Armenia', 'Armenian First League', 2, 'FC Bentonit', 'FBE', 56, 6000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Ijevan', 'Regional', 0, 'FC Bentonit', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Armenian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('arm-afl-andranik', 'Armenia', 'Armenian First League', 2, 'Andranik', 'AND', 56, 6000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Andranik', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Armenian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('arm-afl-araratiaraks', 'Armenia', 'Armenian First League', 2, 'Ararati Araks', 'ARA', 56, 6000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Ararati Araks', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Armenian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('arm-afl-lernayinartsakh', 'Armenia', 'Armenian First League', 2, 'Lernayin Artsakh', 'LAR', 56, 6000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Lernayin Artsakh', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Armenian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('arm-afl-sardarapat2', 'Armenia', 'Armenian First League', 2, 'Sardarapat II', 'SAR2', 56, 6000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Sardarapat II', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Armenian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('arm-afl-mikayerevan', 'Armenia', 'Armenian First League', 2, 'Mika Yerevan', 'MIK', 56, 6000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Yerevan', 'Regional', 0, 'Mika Yerevan', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Armenian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('arm-afl-banants2', 'Armenia', 'Armenian First League', 2, 'Banants II', 'BAN2', 56, 6000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Yerevan', 'Regional', 0, 'Banants II', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Armenian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('arm-afl-ararat2', 'Armenia', 'Armenian First League', 2, 'Ararat-2', 'AR2', 56, 6000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Yerevan', 'Regional', 0, 'Ararat-2', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Armenian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('arm-afl-noah2', 'Armenia', 'Armenian First League', 2, 'Noah II', 'NO2', 56, 6000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Yerevan', 'Regional', 0, 'Noah II', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Armenian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('arm-afl-pyunik2', 'Armenia', 'Armenian First League', 2, 'Pyunik-2', 'PY2', 56, 6000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Yerevan', 'Regional', 0, 'Pyunik-2', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Armenian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('arm-afl-shirak2', 'Armenia', 'Armenian First League', 2, 'Shirak-2', 'SH2', 56, 6000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Gyumri', 'Regional', 0, 'Shirak-2', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Armenian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.'),
('arm-afl-araratarmenia2', 'Armenia', 'Armenian First League', 2, 'Ararat-Armenia-2', 'AA2', 56, 6000000, 'Not listed', '#6B7280', '#1D4ED8', '#FACC15', 'Mid-table', 'Domestic league participant', 'Yerevan', 'Regional', 0, 'Ararat-Armenia-2', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Armenian Cup', 'Not listed', 'Gameplay profile values are estimates, not official club data.');
