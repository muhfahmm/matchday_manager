USE db_matchday_manager;

UPDATE tb_league
SET
  club_name = CASE id
    WHEN 'bel-bpl-beveren' THEN 'Waasland-Beveren'
    WHEN 'bel-bpl-lalouviere' THEN 'RAAL La Louvière'
    WHEN 'bel-bpl-lommelsk' THEN 'Lommel'
    WHEN 'bel-bpl-mechelen' THEN 'KV Mechelen'
    WHEN 'bel-bpl-sinttruiden' THEN 'STVV'
    WHEN 'bel-bpl-unionsg' THEN 'Union Saint-Gilloise'
    WHEN 'bel-cpl-beerschot' THEN 'K Beerschot VA'
    WHEN 'bel-cpl-dender' THEN 'FCV Dender EH'
    WHEN 'bel-cpl-eupen' THEN 'AS Eupen'
    WHEN 'bel-cpl-hasselt' THEN 'Sporting Hasselt'
    WHEN 'bel-cpl-patro' THEN 'Patro Eisden'
    WHEN 'bel-cpl-rfb' THEN 'Francs Borains'
    WHEN 'bel-cpl-virton' THEN 'Excelsior Virton'
    WHEN 'bel-cpl-jonggent' THEN 'Jong KAA Gent'
    WHEN 'bel-cpl-lokeren' THEN 'Lokeren'
    WHEN 'bel-cpl-lierse' THEN 'Lierse Kempenzonen'
    WHEN 'bel-cpl-clubliege' THEN 'RFC Liège'
    WHEN 'bel-cpl-jonggenk' THEN 'Jong Genk'
    WHEN 'bel-cpl-rscafutures' THEN 'RSCA'
    WHEN 'bel-cpl-clubnxt' THEN 'Club NXT'
    WHEN 'bel-cpl-seraing' THEN 'Seraing United'
    ELSE club_name
  END,
  shortname = CASE id
    WHEN 'bel-bpl-beveren' THEN 'WBE'
    WHEN 'bel-bpl-lalouviere' THEN 'RAAL'
    WHEN 'bel-bpl-lommelsk' THEN 'LOM'
    WHEN 'bel-bpl-mechelen' THEN 'KVM'
    WHEN 'bel-bpl-sinttruiden' THEN 'STVV'
    WHEN 'bel-bpl-unionsg' THEN 'USG'
    WHEN 'bel-cpl-beerschot' THEN 'KBV'
    WHEN 'bel-cpl-dender' THEN 'FCD'
    WHEN 'bel-cpl-eupen' THEN 'EUP'
    WHEN 'bel-cpl-hasselt' THEN 'SHS'
    WHEN 'bel-cpl-patro' THEN 'PAT'
    WHEN 'bel-cpl-rfb' THEN 'FRB'
    WHEN 'bel-cpl-virton' THEN 'EXV'
    WHEN 'bel-cpl-jonggent' THEN 'JGT'
    WHEN 'bel-cpl-lokeren' THEN 'LOK'
    WHEN 'bel-cpl-lierse' THEN 'LKP'
    WHEN 'bel-cpl-clubliege' THEN 'RFL'
    WHEN 'bel-cpl-jonggenk' THEN 'JGK'
    WHEN 'bel-cpl-rscafutures' THEN 'RSCA'
    WHEN 'bel-cpl-clubnxt' THEN 'CNX'
    WHEN 'bel-cpl-seraing' THEN 'SER'
    ELSE shortname
  END,
  nickname = CASE id
    WHEN 'bel-bpl-beveren' THEN 'Waasland-Beveren'
    WHEN 'bel-bpl-lalouviere' THEN 'RAAL La Louvière'
    WHEN 'bel-bpl-lommelsk' THEN 'Lommel'
    WHEN 'bel-bpl-mechelen' THEN 'KV Mechelen'
    WHEN 'bel-bpl-sinttruiden' THEN 'STVV'
    WHEN 'bel-bpl-unionsg' THEN 'Union Saint-Gilloise'
    WHEN 'bel-cpl-beerschot' THEN 'K Beerschot VA'
    WHEN 'bel-cpl-dender' THEN 'FCV Dender EH'
    WHEN 'bel-cpl-eupen' THEN 'AS Eupen'
    WHEN 'bel-cpl-hasselt' THEN 'Sporting Hasselt'
    WHEN 'bel-cpl-patro' THEN 'Patro Eisden'
    WHEN 'bel-cpl-rfb' THEN 'Francs Borains'
    WHEN 'bel-cpl-virton' THEN 'Excelsior Virton'
    WHEN 'bel-cpl-jonggent' THEN 'Jong KAA Gent'
    WHEN 'bel-cpl-lokeren' THEN 'Lokeren'
    WHEN 'bel-cpl-lierse' THEN 'Lierse Kempenzonen'
    WHEN 'bel-cpl-clubliege' THEN 'RFC Liège'
    WHEN 'bel-cpl-jonggenk' THEN 'Jong Genk'
    WHEN 'bel-cpl-rscafutures' THEN 'RSCA'
    WHEN 'bel-cpl-clubnxt' THEN 'Club NXT'
    WHEN 'bel-cpl-seraing' THEN 'Seraing United'
    ELSE nickname
  END
WHERE id IN (
  'bel-bpl-beveren',
  'bel-bpl-lalouviere',
  'bel-bpl-lommelsk',
  'bel-bpl-mechelen',
  'bel-bpl-sinttruiden',
  'bel-bpl-unionsg',
  'bel-cpl-beerschot',
  'bel-cpl-dender',
  'bel-cpl-eupen',
  'bel-cpl-hasselt',
  'bel-cpl-patro',
  'bel-cpl-rfb',
  'bel-cpl-virton',
  'bel-cpl-jonggent',
  'bel-cpl-lokeren',
  'bel-cpl-lierse',
  'bel-cpl-clubliege',
  'bel-cpl-jonggenk',
  'bel-cpl-rscafutures',
  'bel-cpl-clubnxt',
  'bel-cpl-seraing'
);

UPDATE tb_league
SET uel = TRUE
WHERE id = 'bel-bpl-unionsg';

DELETE FROM tb_league
WHERE id = 'bel-bpl-unionsaintgilloise'
  AND country = 'Belgium'
  AND league = 'Belgian Pro League';
