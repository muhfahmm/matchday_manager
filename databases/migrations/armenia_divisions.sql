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
