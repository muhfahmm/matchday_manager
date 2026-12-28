USE db_matchday_manager;

START TRANSACTION;

UPDATE tb_league
SET
  club_name = CASE id
    WHEN 'ukr-upl-bukovynachernivtsi' THEN 'Bukovyna'
    WHEN 'ukr-upl-chornomoretsodesa' THEN 'Chornomorets'
    WHEN 'ukr-upl-dynamokyiv' THEN 'Dynamo Kyiv'
    WHEN 'ukr-upl-epitsentrkamianetspod-04' THEN 'Epitsentr'
    WHEN 'ukr-upl-fckharkiv' THEN 'Kharkiv'
    WHEN 'ukr-upl-fckudrivka' THEN 'Kudrivka'
    WHEN 'ukr-upl-karpatylviv' THEN 'Karpaty Lviv'
    WHEN 'ukr-upl-koloskovalivka' THEN 'Kolos'
    WHEN 'ukr-upl-kryvbaskryvyirih' THEN 'Kryvbas'
    WHEN 'ukr-upl-livyiberehkyiv' THEN 'Livyi Bereh'
    WHEN 'ukr-upl-lnzcherkasy' THEN 'LNZ'
    WHEN 'ukr-upl-obolonkyiv' THEN 'Obolon''-Brovar'
    WHEN 'ukr-upl-polissyazhytomyr' THEN 'Polissya Zhytomyr'
    WHEN 'ukr-upl-shakhtardonetsk' THEN 'Shakhtar'
    WHEN 'ukr-upl-veresrivne' THEN 'Veres Rivne'
    WHEN 'ukr-upl-zoryaluhansk' THEN 'Zorya'
    ELSE club_name
  END,
  shortname = CASE id
    WHEN 'ukr-upl-bukovynachernivtsi' THEN 'BUK'
    WHEN 'ukr-upl-chornomoretsodesa' THEN 'CHO'
    WHEN 'ukr-upl-dynamokyiv' THEN 'DYN'
    WHEN 'ukr-upl-epitsentrkamianetspod-04' THEN 'EPI'
    WHEN 'ukr-upl-fckharkiv' THEN 'KHA'
    WHEN 'ukr-upl-fckudrivka' THEN 'KUD'
    WHEN 'ukr-upl-karpatylviv' THEN 'KAR'
    WHEN 'ukr-upl-koloskovalivka' THEN 'KOL'
    WHEN 'ukr-upl-kryvbaskryvyirih' THEN 'KRY'
    WHEN 'ukr-upl-livyiberehkyiv' THEN 'LIV'
    WHEN 'ukr-upl-lnzcherkasy' THEN 'LNZ'
    WHEN 'ukr-upl-obolonkyiv' THEN 'OBB'
    WHEN 'ukr-upl-polissyazhytomyr' THEN 'POL'
    WHEN 'ukr-upl-shakhtardonetsk' THEN 'SHA'
    WHEN 'ukr-upl-veresrivne' THEN 'VER'
    WHEN 'ukr-upl-zoryaluhansk' THEN 'ZOR'
    ELSE shortname
  END,
  nickname = CASE id
    WHEN 'ukr-upl-bukovynachernivtsi' THEN 'Bukovyna'
    WHEN 'ukr-upl-chornomoretsodesa' THEN 'Chornomorets'
    WHEN 'ukr-upl-dynamokyiv' THEN 'Dynamo Kyiv'
    WHEN 'ukr-upl-epitsentrkamianetspod-04' THEN 'Epitsentr'
    WHEN 'ukr-upl-fckharkiv' THEN 'Kharkiv'
    WHEN 'ukr-upl-fckudrivka' THEN 'Kudrivka'
    WHEN 'ukr-upl-karpatylviv' THEN 'Karpaty Lviv'
    WHEN 'ukr-upl-koloskovalivka' THEN 'Kolos'
    WHEN 'ukr-upl-kryvbaskryvyirih' THEN 'Kryvbas'
    WHEN 'ukr-upl-livyiberehkyiv' THEN 'Livyi Bereh'
    WHEN 'ukr-upl-lnzcherkasy' THEN 'LNZ'
    WHEN 'ukr-upl-obolonkyiv' THEN 'Obolon''-Brovar'
    WHEN 'ukr-upl-polissyazhytomyr' THEN 'Polissya Zhytomyr'
    WHEN 'ukr-upl-shakhtardonetsk' THEN 'Shakhtar'
    WHEN 'ukr-upl-veresrivne' THEN 'Veres Rivne'
    WHEN 'ukr-upl-zoryaluhansk' THEN 'Zorya'
    ELSE nickname
  END
WHERE id IN (
  'ukr-upl-bukovynachernivtsi',
  'ukr-upl-chornomoretsodesa',
  'ukr-upl-dynamokyiv',
  'ukr-upl-epitsentrkamianetspod-04',
  'ukr-upl-fckharkiv',
  'ukr-upl-fckudrivka',
  'ukr-upl-karpatylviv',
  'ukr-upl-koloskovalivka',
  'ukr-upl-kryvbaskryvyirih',
  'ukr-upl-livyiberehkyiv',
  'ukr-upl-lnzcherkasy',
  'ukr-upl-obolonkyiv',
  'ukr-upl-polissyazhytomyr',
  'ukr-upl-shakhtardonetsk',
  'ukr-upl-veresrivne',
  'ukr-upl-zoryaluhansk'
);

COMMIT;
