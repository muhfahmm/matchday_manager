USE db_matchday_manager;

UPDATE tb_league
SET
  club_name = CASE id
    WHEN 'aut-ab-austrialustenau' THEN 'A. Lustenau'
    WHEN 'aut-ab-grazerak' THEN 'GAK'
    WHEN 'aut-ab-redbullsalzburg' THEN 'RB Salzburg'
    WHEN 'aut-ab-rheindorfaltach' THEN 'Altach'
    WHEN 'aut-ab-skrapid' THEN 'Rapid'
    WHEN 'aut-ab-sturmgraz' THEN 'Sturm'
    WHEN 'aut-ab-svried' THEN 'Ried'
    WHEN 'aut-ab-tsvhartberg' THEN 'Hartberg'
    WHEN 'aut-ab-wolfsbergerac' THEN 'WAC'
    WHEN 'aut-ab-wsgtirol' THEN 'Tirol'
    WHEN 'aze-az-imishli' THEN 'İmişli'
    WHEN 'aze-az-kapaz' THEN 'Kəpəz'
    WHEN 'aze-az-neftchi' THEN 'Neftçi'
    WHEN 'aze-az-qabala' THEN 'Qəbələ'
    WHEN 'aze-az-shafa' THEN 'Şəfa'
    WHEN 'aze-az-shamakhi' THEN 'Şamaxı'
    WHEN 'aze-az-sumgayit' THEN 'Sumqayıt'
    WHEN 'aze-az-zira' THEN 'Zirə'
    WHEN 'bih-pl-boracbanjaluka' THEN 'Borac'
    WHEN 'bih-pl-bsk' THEN 'Banja Luka'
    WHEN 'bih-pl-radnik' THEN 'Radnik Bijeljina'
    WHEN 'bih-pl-sloga' THEN 'Sloga Doboj'
    WHEN 'bih-pl-sirokibrijeg' THEN 'Siroki Brijeg'
    WHEN 'bih-pl-velez' THEN 'Velež Mostar'
    WHEN 'bih-pl-zrinjski' THEN 'Zrinjski Mostar'
    WHEN 'bul-fpl-dunav' THEN 'Dunav Ruse'
    WHEN 'bul-fpl-lokomotivsofia' THEN 'FC Lokomotiv Sofia'
    WHEN 'bul-fpl-septemvri' THEN 'PFC Septemvri Sofia'
    WHEN 'bul-fpl-slavia' THEN 'Slavia Sofia'
    WHEN 'bul-fpl-spartakvarna' THEN 'FC Spartak Varna'
    ELSE club_name
  END,
  shortname = CASE id
    WHEN 'aut-ab-austrialustenau' THEN 'ALU'
    WHEN 'aut-ab-grazerak' THEN 'GAK'
    WHEN 'aut-ab-redbullsalzburg' THEN 'RBS'
    WHEN 'aut-ab-rheindorfaltach' THEN 'ALT'
    WHEN 'aut-ab-skrapid' THEN 'RAP'
    WHEN 'aut-ab-sturmgraz' THEN 'STU'
    WHEN 'aut-ab-svried' THEN 'RIE'
    WHEN 'aut-ab-tsvhartberg' THEN 'HAR'
    WHEN 'aut-ab-wolfsbergerac' THEN 'WAC'
    WHEN 'aut-ab-wsgtirol' THEN 'TIR'
    WHEN 'aze-az-imishli' THEN 'IMI'
    WHEN 'aze-az-kapaz' THEN 'KAP'
    WHEN 'aze-az-neftchi' THEN 'NEF'
    WHEN 'aze-az-qabala' THEN 'QEB'
    WHEN 'aze-az-shafa' THEN 'SHF'
    WHEN 'aze-az-shamakhi' THEN 'SHA'
    WHEN 'aze-az-sumgayit' THEN 'SUM'
    WHEN 'aze-az-zira' THEN 'ZIR'
    WHEN 'bih-pl-boracbanjaluka' THEN 'BOR'
    WHEN 'bih-pl-bsk' THEN 'BLU'
    WHEN 'bih-pl-radnik' THEN 'RAB'
    WHEN 'bih-pl-sloga' THEN 'SLD'
    WHEN 'bih-pl-sirokibrijeg' THEN 'SBR'
    WHEN 'bih-pl-velez' THEN 'VEM'
    WHEN 'bih-pl-zrinjski' THEN 'ZRM'
    WHEN 'bul-fpl-dunav' THEN 'DUR'
    WHEN 'bul-fpl-lokomotivsofia' THEN 'FLS'
    WHEN 'bul-fpl-septemvri' THEN 'PSS'
    WHEN 'bul-fpl-slavia' THEN 'SLS'
    WHEN 'bul-fpl-spartakvarna' THEN 'FSV'
    ELSE shortname
  END,
  nickname = CASE id
    WHEN 'aut-ab-austrialustenau' THEN 'A. Lustenau'
    WHEN 'aut-ab-grazerak' THEN 'GAK'
    WHEN 'aut-ab-redbullsalzburg' THEN 'RB Salzburg'
    WHEN 'aut-ab-rheindorfaltach' THEN 'Altach'
    WHEN 'aut-ab-skrapid' THEN 'Rapid'
    WHEN 'aut-ab-sturmgraz' THEN 'Sturm'
    WHEN 'aut-ab-svried' THEN 'Ried'
    WHEN 'aut-ab-tsvhartberg' THEN 'Hartberg'
    WHEN 'aut-ab-wolfsbergerac' THEN 'WAC'
    WHEN 'aut-ab-wsgtirol' THEN 'Tirol'
    WHEN 'aze-az-imishli' THEN 'İmişli'
    WHEN 'aze-az-kapaz' THEN 'Kəpəz'
    WHEN 'aze-az-neftchi' THEN 'Neftçi'
    WHEN 'aze-az-qabala' THEN 'Qəbələ'
    WHEN 'aze-az-shafa' THEN 'Şəfa'
    WHEN 'aze-az-shamakhi' THEN 'Şamaxı'
    WHEN 'aze-az-sumgayit' THEN 'Sumqayıt'
    WHEN 'aze-az-zira' THEN 'Zirə'
    WHEN 'bih-pl-boracbanjaluka' THEN 'Borac'
    WHEN 'bih-pl-bsk' THEN 'Banja Luka'
    WHEN 'bih-pl-radnik' THEN 'Radnik Bijeljina'
    WHEN 'bih-pl-sloga' THEN 'Sloga Doboj'
    WHEN 'bih-pl-sirokibrijeg' THEN 'Siroki Brijeg'
    WHEN 'bih-pl-velez' THEN 'Velež Mostar'
    WHEN 'bih-pl-zrinjski' THEN 'Zrinjski Mostar'
    WHEN 'bul-fpl-dunav' THEN 'Dunav Ruse'
    WHEN 'bul-fpl-lokomotivsofia' THEN 'FC Lokomotiv Sofia'
    WHEN 'bul-fpl-septemvri' THEN 'PFC Septemvri Sofia'
    WHEN 'bul-fpl-slavia' THEN 'Slavia Sofia'
    WHEN 'bul-fpl-spartakvarna' THEN 'FC Spartak Varna'
    ELSE nickname
  END
WHERE id IN (
  'aut-ab-austrialustenau',
  'aut-ab-grazerak',
  'aut-ab-redbullsalzburg',
  'aut-ab-rheindorfaltach',
  'aut-ab-skrapid',
  'aut-ab-sturmgraz',
  'aut-ab-svried',
  'aut-ab-tsvhartberg',
  'aut-ab-wolfsbergerac',
  'aut-ab-wsgtirol',
  'aze-az-imishli',
  'aze-az-kapaz',
  'aze-az-neftchi',
  'aze-az-qabala',
  'aze-az-shafa',
  'aze-az-shamakhi',
  'aze-az-sumgayit',
  'aze-az-zira',
  'bih-pl-boracbanjaluka',
  'bih-pl-bsk',
  'bih-pl-radnik',
  'bih-pl-sloga',
  'bih-pl-sirokibrijeg',
  'bih-pl-velez',
  'bih-pl-zrinjski',
  'bul-fpl-dunav',
  'bul-fpl-lokomotivsofia',
  'bul-fpl-septemvri',
  'bul-fpl-slavia',
  'bul-fpl-spartakvarna'
);
