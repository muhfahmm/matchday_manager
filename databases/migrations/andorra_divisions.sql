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
