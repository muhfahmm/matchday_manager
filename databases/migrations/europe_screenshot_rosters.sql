USE db_matchday_manager;

START TRANSACTION;

UPDATE tb_league
SET
  club_name = CASE id
    WHEN 'cro-hnl-gorica' THEN 'HNK Gorica'
    WHEN 'cro-hnl-lokomotiva' THEN 'NK Lokomotiva'
    WHEN 'cro-hnl-slavenbelupo' THEN 'Slaven Koprivnica'
    WHEN 'cyp-cfd-aellimassol' THEN 'AEL'
    WHEN 'cyp-cfd-anorthosisfamagusta' THEN 'Anorthosis'
    WHEN 'cyp-cfd-apollonlimassol' THEN 'Apollon'
    WHEN 'cyp-cfd-krasavaeny' THEN 'Digenis Ipsona'
    WHEN 'cyp-cfd-neasalamina' THEN 'Nea Salamis'
    WHEN 'cyp-cfd-omonia29m' THEN 'Omonia 29is Maiou'
    WHEN 'cyp-cfd-omonianicosia' THEN 'Omonia'
    WHEN 'cyp-cfd-pafosfc' THEN 'Pafos'
    WHEN 'cze-cfl-1fcslovacko' THEN 'Slovácko'
    WHEN 'cze-cfl-acspartaprague' THEN 'Sparta Praha'
    WHEN 'cze-cfl-fcbanikostrava' THEN 'Baník Ostrava'
    WHEN 'cze-cfl-fchradeckralove' THEN 'Hradec Kralove'
    WHEN 'cze-cfl-fcslovanliberec' THEN 'Liberec'
    WHEN 'cze-cfl-fcviktoriaplzen' THEN 'Viktoria Plzen'
    WHEN 'cze-cfl-fczbrojovkabrno' THEN 'Brno'
    WHEN 'cze-cfl-fczlin' THEN 'Zlín'
    WHEN 'cze-cfl-fkjablonec' THEN 'Jablonec'
    WHEN 'cze-cfl-fkmladaboleslav' THEN 'Mladá Boleslav'
    WHEN 'cze-cfl-fkteplice' THEN 'Teplice'
    WHEN 'cze-cfl-skartisbrno' THEN 'Artis'
    WHEN 'cze-cfl-sksigmaolomouc' THEN 'Sigma Olomouc'
    WHEN 'cze-cfl-skslaviaprague' THEN 'Slavia Praha'
    WHEN 'den-dsl-horsens' THEN 'AC Horsens'
    WHEN 'den-dsl-lyngby' THEN 'Lyngby BK'
    WHEN 'den-dsl-ob' THEN 'Odense BK'
    WHEN 'den-dsl-randers' THEN 'Randers FC'
    WHEN 'fin-vl-acoulu' THEN 'Oulu'
    WHEN 'fin-vl-fcinter' THEN 'Inter Turku'
    WHEN 'fin-vl-fclahti' THEN 'Lahti'
    WHEN 'fin-vl-ffjaro' THEN 'Jaro'
    WHEN 'fin-vl-ifgnistan' THEN 'Gnistan'
    WHEN 'fin-vl-ifkmariehamn' THEN 'KTP'
    WHEN 'fra-l1-lemans' THEN 'Le Mans FC'
    WHEN 'fra-l1-lille' THEN 'LOSC'
    WHEN 'fra-l1-parisfc' THEN 'Paris'
    WHEN 'fra-l1-parissaintgermain' THEN 'PSG'
    WHEN 'geo-el-dilagori' THEN 'Dila'
    WHEN 'geo-el-gagra' THEN 'FC Gagra'
    WHEN 'geo-el-iberia1999' THEN 'FC Saburtalo'
    WHEN 'geo-el-meshakhte' THEN 'Meshakhte Tkibuli'
    WHEN 'geo-el-rustavi' THEN 'FC Metalurgi Rustavi'
    WHEN 'geo-el-samguralitskaltubo' THEN 'FC Samgurali Tskaltubo'
    WHEN 'ger-bl-1fckoln' THEN 'Köln'
    WHEN 'ger-bl-bayerleverkusen' THEN 'Leverkusen'
    WHEN 'ger-bl-bayernmunich' THEN 'Bayern'
    WHEN 'ger-bl-borussiadortmund' THEN 'Dortmund'
    WHEN 'ger-bl-borussiamonchengladbach' THEN 'Mönchengladbach'
    WHEN 'ger-bl-fcaugsburg' THEN 'Augsburg'
    WHEN 'ger-bl-rbleipzig' THEN 'Leipzig'
    WHEN 'ger-bl-scfreiburg' THEN 'Freiburg'
    WHEN 'ger-bl-scpaderborn' THEN 'Paderborn'
    WHEN 'ger-bl-svelversberg' THEN 'Elversberg'
    WHEN 'ger-bl-tsghoffenheim' THEN 'Hoffenheim'
    WHEN 'ger-bl-vfbstuttgart' THEN 'VfB'
    WHEN 'ger-bl-werderbremen' THEN 'Bremen'
    WHEN 'gib-gfl-lincolnredimps' THEN 'Lincoln'
    WHEN 'gib-gfl-lynx' THEN 'Lynx F.C.'
    WHEN 'gib-gfl-fcmagpies' THEN 'Magpies'
    WHEN 'gib-gfl-monscalpe' THEN 'Mons Calpe SC'
    ELSE club_name
  END,
  shortname = CASE id
    WHEN 'cro-hnl-gorica' THEN 'HNK'
    WHEN 'cro-hnl-lokomotiva' THEN 'NKL'
    WHEN 'cro-hnl-slavenbelupo' THEN 'SLA'
    WHEN 'cyp-cfd-aellimassol' THEN 'AEL'
    WHEN 'cyp-cfd-anorthosisfamagusta' THEN 'ANO'
    WHEN 'cyp-cfd-apollonlimassol' THEN 'APO'
    WHEN 'cyp-cfd-krasavaeny' THEN 'DIG'
    WHEN 'cyp-cfd-neasalamina' THEN 'NEA'
    WHEN 'cyp-cfd-omonia29m' THEN 'OMO'
    WHEN 'cyp-cfd-omonianicosia' THEN 'OMO'
    WHEN 'cyp-cfd-pafosfc' THEN 'PAF'
    WHEN 'cze-cfl-1fcslovacko' THEN 'SLO'
    WHEN 'cze-cfl-acspartaprague' THEN 'SPA'
    WHEN 'cze-cfl-fcbanikostrava' THEN 'BAN'
    WHEN 'cze-cfl-fchradeckralove' THEN 'HRA'
    WHEN 'cze-cfl-fcslovanliberec' THEN 'LIB'
    WHEN 'cze-cfl-fcviktoriaplzen' THEN 'VIK'
    WHEN 'cze-cfl-fczbrojovkabrno' THEN 'BRN'
    WHEN 'cze-cfl-fczlin' THEN 'ZLI'
    WHEN 'cze-cfl-fkjablonec' THEN 'JAB'
    WHEN 'cze-cfl-fkmladaboleslav' THEN 'MLA'
    WHEN 'cze-cfl-fkteplice' THEN 'TEP'
    WHEN 'cze-cfl-skartisbrno' THEN 'ART'
    WHEN 'cze-cfl-sksigmaolomouc' THEN 'SIG'
    WHEN 'cze-cfl-skslaviaprague' THEN 'SLA'
    WHEN 'den-dsl-horsens' THEN 'ACH'
    WHEN 'den-dsl-lyngby' THEN 'LYN'
    WHEN 'den-dsl-ob' THEN 'ODE'
    WHEN 'den-dsl-randers' THEN 'RAN'
    WHEN 'fin-vl-acoulu' THEN 'OUL'
    WHEN 'fin-vl-fcinter' THEN 'INT'
    WHEN 'fin-vl-fclahti' THEN 'LAH'
    WHEN 'fin-vl-ffjaro' THEN 'JAR'
    WHEN 'fin-vl-ifgnistan' THEN 'GNI'
    WHEN 'fin-vl-ifkmariehamn' THEN 'KTP'
    WHEN 'fra-l1-lemans' THEN 'LEM'
    WHEN 'fra-l1-lille' THEN 'LOS'
    WHEN 'fra-l1-parisfc' THEN 'PAR'
    WHEN 'fra-l1-parissaintgermain' THEN 'PSG'
    WHEN 'geo-el-dilagori' THEN 'DIL'
    WHEN 'geo-el-gagra' THEN 'FCG'
    WHEN 'geo-el-iberia1999' THEN 'FCS'
    WHEN 'geo-el-meshakhte' THEN 'MES'
    WHEN 'geo-el-rustavi' THEN 'FCM'
    WHEN 'geo-el-samguralitskaltubo' THEN 'FCS'
    WHEN 'ger-bl-1fckoln' THEN 'KOL'
    WHEN 'ger-bl-bayerleverkusen' THEN 'LEV'
    WHEN 'ger-bl-bayernmunich' THEN 'BAY'
    WHEN 'ger-bl-borussiadortmund' THEN 'DOR'
    WHEN 'ger-bl-borussiamonchengladbach' THEN 'MON'
    WHEN 'ger-bl-fcaugsburg' THEN 'AUG'
    WHEN 'ger-bl-rbleipzig' THEN 'LEI'
    WHEN 'ger-bl-scfreiburg' THEN 'FRE'
    WHEN 'ger-bl-scpaderborn' THEN 'PAD'
    WHEN 'ger-bl-svelversberg' THEN 'ELV'
    WHEN 'ger-bl-tsghoffenheim' THEN 'HOF'
    WHEN 'ger-bl-vfbstuttgart' THEN 'VFB'
    WHEN 'ger-bl-werderbremen' THEN 'BRE'
    WHEN 'gib-gfl-lincolnredimps' THEN 'LIN'
    WHEN 'gib-gfl-lynx' THEN 'LYN'
    WHEN 'gib-gfl-fcmagpies' THEN 'MAG'
    WHEN 'gib-gfl-monscalpe' THEN 'MON'
    ELSE shortname
  END,
  based_city = CASE id
    WHEN 'cro-hnl-lokomotiva' THEN 'Zagreb'
    WHEN 'cro-hnl-slavenbelupo' THEN 'Koprivnica'
    WHEN 'cyp-cfd-krasavaeny' THEN 'Ipsonas'
    WHEN 'cyp-cfd-omonia29m' THEN 'Nicosia'
    WHEN 'fin-vl-ifkmariehamn' THEN 'Kotka'
    WHEN 'geo-el-dilagori' THEN 'Gori'
    WHEN 'geo-el-iberia1999' THEN 'Tbilisi'
    ELSE based_city
  END,
  nickname = CASE id
    WHEN 'cro-hnl-gorica' THEN 'HNK Gorica'
    WHEN 'cro-hnl-lokomotiva' THEN 'NK Lokomotiva'
    WHEN 'cro-hnl-slavenbelupo' THEN 'Slaven Koprivnica'
    WHEN 'cyp-cfd-aellimassol' THEN 'AEL'
    WHEN 'cyp-cfd-anorthosisfamagusta' THEN 'Anorthosis'
    WHEN 'cyp-cfd-apollonlimassol' THEN 'Apollon'
    WHEN 'cyp-cfd-krasavaeny' THEN 'Digenis Ipsona'
    WHEN 'cyp-cfd-neasalamina' THEN 'Nea Salamis'
    WHEN 'cyp-cfd-omonia29m' THEN 'Omonia 29is Maiou'
    WHEN 'cyp-cfd-omonianicosia' THEN 'Omonia'
    WHEN 'cyp-cfd-pafosfc' THEN 'Pafos'
    WHEN 'cze-cfl-1fcslovacko' THEN 'Slovácko'
    WHEN 'cze-cfl-acspartaprague' THEN 'Sparta Praha'
    WHEN 'cze-cfl-fcbanikostrava' THEN 'Baník Ostrava'
    WHEN 'cze-cfl-fchradeckralove' THEN 'Hradec Kralove'
    WHEN 'cze-cfl-fcslovanliberec' THEN 'Liberec'
    WHEN 'cze-cfl-fcviktoriaplzen' THEN 'Viktoria Plzen'
    WHEN 'cze-cfl-fczbrojovkabrno' THEN 'Brno'
    WHEN 'cze-cfl-fczlin' THEN 'Zlín'
    WHEN 'cze-cfl-fkjablonec' THEN 'Jablonec'
    WHEN 'cze-cfl-fkmladaboleslav' THEN 'Mladá Boleslav'
    WHEN 'cze-cfl-fkteplice' THEN 'Teplice'
    WHEN 'cze-cfl-skartisbrno' THEN 'Artis'
    WHEN 'cze-cfl-sksigmaolomouc' THEN 'Sigma Olomouc'
    WHEN 'cze-cfl-skslaviaprague' THEN 'Slavia Praha'
    WHEN 'den-dsl-horsens' THEN 'AC Horsens'
    WHEN 'den-dsl-lyngby' THEN 'Lyngby BK'
    WHEN 'den-dsl-ob' THEN 'Odense BK'
    WHEN 'den-dsl-randers' THEN 'Randers FC'
    WHEN 'fin-vl-acoulu' THEN 'Oulu'
    WHEN 'fin-vl-fcinter' THEN 'Inter Turku'
    WHEN 'fin-vl-fclahti' THEN 'Lahti'
    WHEN 'fin-vl-ffjaro' THEN 'Jaro'
    WHEN 'fin-vl-ifgnistan' THEN 'Gnistan'
    WHEN 'fin-vl-ifkmariehamn' THEN 'KTP'
    WHEN 'fra-l1-lemans' THEN 'Le Mans FC'
    WHEN 'fra-l1-lille' THEN 'LOSC'
    WHEN 'fra-l1-parisfc' THEN 'Paris'
    WHEN 'fra-l1-parissaintgermain' THEN 'PSG'
    WHEN 'geo-el-dilagori' THEN 'Dila'
    WHEN 'geo-el-gagra' THEN 'FC Gagra'
    WHEN 'geo-el-iberia1999' THEN 'FC Saburtalo'
    WHEN 'geo-el-meshakhte' THEN 'Meshakhte Tkibuli'
    WHEN 'geo-el-rustavi' THEN 'FC Metalurgi Rustavi'
    WHEN 'geo-el-samguralitskaltubo' THEN 'FC Samgurali Tskaltubo'
    WHEN 'ger-bl-1fckoln' THEN 'Köln'
    WHEN 'ger-bl-bayerleverkusen' THEN 'Leverkusen'
    WHEN 'ger-bl-bayernmunich' THEN 'Bayern'
    WHEN 'ger-bl-borussiadortmund' THEN 'Dortmund'
    WHEN 'ger-bl-borussiamonchengladbach' THEN 'Mönchengladbach'
    WHEN 'ger-bl-fcaugsburg' THEN 'Augsburg'
    WHEN 'ger-bl-rbleipzig' THEN 'Leipzig'
    WHEN 'ger-bl-scfreiburg' THEN 'Freiburg'
    WHEN 'ger-bl-scpaderborn' THEN 'Paderborn'
    WHEN 'ger-bl-svelversberg' THEN 'Elversberg'
    WHEN 'ger-bl-tsghoffenheim' THEN 'Hoffenheim'
    WHEN 'ger-bl-vfbstuttgart' THEN 'VfB'
    WHEN 'ger-bl-werderbremen' THEN 'Bremen'
    WHEN 'gib-gfl-lincolnredimps' THEN 'Lincoln'
    WHEN 'gib-gfl-lynx' THEN 'Lynx F.C.'
    WHEN 'gib-gfl-fcmagpies' THEN 'Magpies'
    WHEN 'gib-gfl-monscalpe' THEN 'Mons Calpe SC'
    ELSE nickname
  END
WHERE id IN (
  'cro-hnl-gorica',
  'cro-hnl-lokomotiva',
  'cro-hnl-slavenbelupo',
  'cyp-cfd-aellimassol',
  'cyp-cfd-anorthosisfamagusta',
  'cyp-cfd-apollonlimassol',
  'cyp-cfd-krasavaeny',
  'cyp-cfd-neasalamina',
  'cyp-cfd-omonia29m',
  'cyp-cfd-omonianicosia',
  'cyp-cfd-pafosfc',
  'cze-cfl-1fcslovacko',
  'cze-cfl-acspartaprague',
  'cze-cfl-fcbanikostrava',
  'cze-cfl-fchradeckralove',
  'cze-cfl-fcslovanliberec',
  'cze-cfl-fcviktoriaplzen',
  'cze-cfl-fczbrojovkabrno',
  'cze-cfl-fczlin',
  'cze-cfl-fkjablonec',
  'cze-cfl-fkmladaboleslav',
  'cze-cfl-fkteplice',
  'cze-cfl-skartisbrno',
  'cze-cfl-sksigmaolomouc',
  'cze-cfl-skslaviaprague',
  'den-dsl-horsens',
  'den-dsl-lyngby',
  'den-dsl-ob',
  'den-dsl-randers',
  'fin-vl-acoulu',
  'fin-vl-fcinter',
  'fin-vl-fclahti',
  'fin-vl-ffjaro',
  'fin-vl-ifgnistan',
  'fin-vl-ifkmariehamn',
  'fra-l1-lemans',
  'fra-l1-lille',
  'fra-l1-parisfc',
  'fra-l1-parissaintgermain',
  'geo-el-dilagori',
  'geo-el-gagra',
  'geo-el-iberia1999',
  'geo-el-meshakhte',
  'geo-el-rustavi',
  'geo-el-samguralitskaltubo',
  'ger-bl-1fckoln',
  'ger-bl-bayerleverkusen',
  'ger-bl-bayernmunich',
  'ger-bl-borussiadortmund',
  'ger-bl-borussiamonchengladbach',
  'ger-bl-fcaugsburg',
  'ger-bl-rbleipzig',
  'ger-bl-scfreiburg',
  'ger-bl-scpaderborn',
  'ger-bl-svelversberg',
  'ger-bl-tsghoffenheim',
  'ger-bl-vfbstuttgart',
  'ger-bl-werderbremen',
  'gib-gfl-lincolnredimps',
  'gib-gfl-lynx',
  'gib-gfl-fcmagpies',
  'gib-gfl-monscalpe'
);

-- Remove duplicate Sparta row; keep canonical ID cze-cfl-acspartaprague.
DELETE FROM tb_league WHERE id = 'cze-cfl-spartaprague';
UPDATE tb_league SET uel = TRUE WHERE id = 'cze-cfl-acspartaprague';

-- Czechia - Czech National Football League (tier 2)
INSERT IGNORE INTO tb_league
  (id, country, league, tier, club_name, shortname, ovr, transfer_budget, stadium_name, kit_home_style, kit_away_style, kit_third_style, board_expectation, prediction, based_city, reputation_label, founded, nickname, board_culture, supporter_culture, club_status, owner_status, finances, stadium_capacity, training_facilities, youth_facilities, cup_competitions, notable_rivals, transfer_policy)
VALUES
('cze-cnl-vysocinajihlava', 'Czechia', 'Czech National Football League', 2, 'Vysočina Jihlava', 'VYS', 57, 6000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Vysočina Jihlava', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Czech Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('cze-cnl-karvina', 'Czechia', 'Czech National Football League', 2, 'Karviná', 'KAR', 57, 6000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Karviná', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Czech Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('cze-cnl-duklapraha', 'Czechia', 'Czech National Football League', 2, 'Dukla Praha', 'DUK', 57, 6000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Dukla Praha', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Czech Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('cze-cnl-pribram', 'Czechia', 'Czech National Football League', 2, 'Příbram', 'PRI', 57, 6000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Příbram', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Czech Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('cze-cnl-taborsko', 'Czechia', 'Czech National Football League', 2, 'Táborsko', 'TAB', 57, 6000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Táborsko', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Czech Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('cze-cnl-vlasim', 'Czechia', 'Czech National Football League', 2, 'Vlašim', 'VLA', 57, 6000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Vlašim', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Czech Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('cze-cnl-arsenalcl', 'Czechia', 'Czech National Football League', 2, 'Arsenal ČL', 'ARS', 57, 6000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Arsenal ČL', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Czech Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('cze-cnl-viktoriazizkov', 'Czechia', 'Czech National Football League', 2, 'Viktoria Žižkov', 'VIK', 57, 6000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Viktoria Žižkov', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Czech Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('cze-cnl-ustinadlabem', 'Czechia', 'Czech National Football League', 2, 'Ústí nad Labem', 'UST', 57, 6000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Ústí nad Labem', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Czech Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('cze-cnl-banikb', 'Czechia', 'Czech National Football League', 2, 'Baník B', 'BAN', 57, 6000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Baník B', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Czech Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('cze-cnl-opava', 'Czechia', 'Czech National Football League', 2, 'Opava', 'OPA', 57, 6000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Opava', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Czech Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('cze-cnl-slaviapragueb', 'Czechia', 'Czech National Football League', 2, 'Slavia Prague B', 'SLA', 57, 6000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Slavia Prague B', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Czech Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('cze-cnl-1skprostejov', 'Czechia', 'Czech National Football League', 2, '1. SK Prostějov', '1SK', 57, 6000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, '1. SK Prostějov', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Czech Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('cze-cnl-kladno', 'Czechia', 'Czech National Football League', 2, 'Kladno', 'KLA', 57, 6000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Kladno', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Czech Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('cze-cnl-trinec', 'Czechia', 'Czech National Football League', 2, 'Třinec', 'TRI', 57, 6000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Třinec', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Czech Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('cze-cnl-hanackaslavia', 'Czechia', 'Czech National Football League', 2, 'Hanácká Slavia', 'HAN', 57, 6000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Hanácká Slavia', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Czech Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.');

-- Denmark - Danish 1st Division (tier 2)
INSERT IGNORE INTO tb_league
  (id, country, league, tier, club_name, shortname, ovr, transfer_budget, stadium_name, kit_home_style, kit_away_style, kit_third_style, board_expectation, prediction, based_city, reputation_label, founded, nickname, board_culture, supporter_culture, club_status, owner_status, finances, stadium_capacity, training_facilities, youth_facilities, cup_competitions, notable_rivals, transfer_policy)
VALUES
('den-1d-hvidovre', 'Denmark', 'Danish 1st Division', 2, 'Hvidovre', 'HVI', 57, 6000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Hvidovre', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('den-1d-vejleboldklub', 'Denmark', 'Danish 1st Division', 2, 'Vejle Boldklub', 'VEJ', 57, 6000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Vejle Boldklub', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('den-1d-fcfredericia', 'Denmark', 'Danish 1st Division', 2, 'FC Fredericia', 'FCF', 57, 6000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'FC Fredericia', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('den-1d-akademiskboldklub', 'Denmark', 'Danish 1st Division', 2, 'Akademisk Boldklub', 'AKA', 57, 6000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Akademisk Boldklub', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('den-1d-aab', 'Denmark', 'Danish 1st Division', 2, 'AaB', 'AAB', 57, 6000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'AaB', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('den-1d-aarhusfremad', 'Denmark', 'Danish 1st Division', 2, 'Aarhus Fremad', 'AAR', 57, 6000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Aarhus Fremad', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('den-1d-koldingif', 'Denmark', 'Danish 1st Division', 2, 'Kolding IF', 'KOL', 57, 6000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Kolding IF', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('den-1d-hillerod', 'Denmark', 'Danish 1st Division', 2, 'Hillerød', 'HIL', 57, 6000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Hillerød', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('den-1d-esbjerg', 'Denmark', 'Danish 1st Division', 2, 'Esbjerg', 'ESB', 57, 6000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Esbjerg', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('den-1d-hobro', 'Denmark', 'Danish 1st Division', 2, 'Hobro', 'HOB', 57, 6000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Hobro', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('den-1d-hbkoge', 'Denmark', 'Danish 1st Division', 2, 'HB Køge', 'HBK', 57, 6000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'HB Køge', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('den-1d-vendsysselff', 'Denmark', 'Danish 1st Division', 2, 'Vendsyssel FF', 'VEN', 57, 6000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Vendsyssel FF', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Danish Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.');

-- France - Ligue 2 (tier 2)
INSERT IGNORE INTO tb_league
  (id, country, league, tier, club_name, shortname, ovr, transfer_budget, stadium_name, kit_home_style, kit_away_style, kit_third_style, board_expectation, prediction, based_city, reputation_label, founded, nickname, board_culture, supporter_culture, club_status, owner_status, finances, stadium_capacity, training_facilities, youth_facilities, cup_competitions, notable_rivals, transfer_policy)
VALUES
('fra-l2-saintetienne', 'France', 'Ligue 2', 2, 'Saint-Etienne', 'SAI', 57, 6000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Saint-Etienne', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-l2-asnancylorraine', 'France', 'Ligue 2', 2, 'AS Nancy-Lorraine', 'ASN', 57, 6000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'AS Nancy-Lorraine', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-l2-reims', 'France', 'Ligue 2', 2, 'Reims', 'REI', 57, 6000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Reims', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-l2-montpellier', 'France', 'Ligue 2', 2, 'Montpellier', 'MON', 57, 6000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Montpellier', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-l2-usldunkerque', 'France', 'Ligue 2', 2, 'USL Dunkerque', 'USL', 57, 6000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'USL Dunkerque', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-l2-metz', 'France', 'Ligue 2', 2, 'Metz', 'MET', 57, 6000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Metz', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-l2-redstar', 'France', 'Ligue 2', 2, 'Red Star', 'RED', 57, 6000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Red Star', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-l2-dijon', 'France', 'Ligue 2', 2, 'Dijon', 'DIJ', 57, 6000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Dijon', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-l2-pau', 'France', 'Ligue 2', 2, 'Pau', 'PAU', 57, 6000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Pau', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-l2-annecyfc', 'France', 'Ligue 2', 2, 'Annecy FC', 'ANN', 57, 6000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Annecy FC', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-l2-boulogne', 'France', 'Ligue 2', 2, 'Boulogne', 'BOU', 57, 6000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Boulogne', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-l2-nantes', 'France', 'Ligue 2', 2, 'Nantes', 'NAN', 57, 6000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Nantes', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-l2-guingamp', 'France', 'Ligue 2', 2, 'Guingamp', 'GUI', 57, 6000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Guingamp', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-l2-rodezaf', 'France', 'Ligue 2', 2, 'Rodez AF', 'ROD', 57, 6000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Rodez AF', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-l2-sochaux', 'France', 'Ligue 2', 2, 'Sochaux', 'SOC', 57, 6000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Sochaux', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-l2-laval', 'France', 'Ligue 2', 2, 'Laval', 'LAV', 57, 6000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Laval', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-l2-clermont', 'France', 'Ligue 2', 2, 'Clermont', 'CLE', 57, 6000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Clermont', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-l2-grenoblefoot38', 'France', 'Ligue 2', 2, 'Grenoble Foot 38', 'GRE', 57, 6000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Grenoble Foot 38', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.');

-- France - Championnat National (tier 3)
INSERT IGNORE INTO tb_league
  (id, country, league, tier, club_name, shortname, ovr, transfer_budget, stadium_name, kit_home_style, kit_away_style, kit_third_style, board_expectation, prediction, based_city, reputation_label, founded, nickname, board_culture, supporter_culture, club_status, owner_status, finances, stadium_capacity, training_facilities, youth_facilities, cup_competitions, notable_rivals, transfer_policy)
VALUES
('fra-nat-laroche', 'France', 'Championnat National', 3, 'La Roche', 'LAR', 53, 4000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'La Roche', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-nat-amienssc', 'France', 'Championnat National', 3, 'Amiens SC', 'AMI', 53, 4000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Amiens SC', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-nat-rouen', 'France', 'Championnat National', 3, 'Rouen', 'ROU', 53, 4000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Rouen', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-nat-fcversailles78', 'France', 'Championnat National', 3, 'FC Versailles 78', 'FCV', 53, 4000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'FC Versailles 78', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-nat-ascannes', 'France', 'Championnat National', 3, 'AS Cannes', 'ASC', 53, 4000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'AS Cannes', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-nat-fleury91', 'France', 'Championnat National', 3, 'Fleury 91', 'FLE', 53, 4000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Fleury 91', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-nat-concarneau', 'France', 'Championnat National', 3, 'Concarneau', 'CON', 53, 4000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Concarneau', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-nat-caen', 'France', 'Championnat National', 3, 'Caen', 'CAE', 53, 4000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Caen', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-nat-quevilly', 'France', 'Championnat National', 3, 'Quevilly', 'QUE', 53, 4000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Quevilly', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-nat-orleans', 'France', 'Championnat National', 3, 'Orléans', 'ORL', 53, 4000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Orléans', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-nat-lepuyfoot43', 'France', 'Championnat National', 3, 'Le Puy Foot 43', 'LEP', 53, 4000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Le Puy Foot 43', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-nat-thionville', 'France', 'Championnat National', 3, 'Thionville', 'THI', 53, 4000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Thionville', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-nat-bastia', 'France', 'Championnat National', 3, 'Bastia', 'BAS', 53, 4000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Bastia', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-nat-paris13atletico', 'France', 'Championnat National', 3, 'Paris 13 Atletico', 'PAR', 53, 4000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Paris 13 Atletico', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-nat-valenciennes', 'France', 'Championnat National', 3, 'Valenciennes', 'VAL', 53, 4000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Valenciennes', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-nat-villefranche', 'France', 'Championnat National', 3, 'Villefranche', 'VIL', 53, 4000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Villefranche', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-nat-aubagne', 'France', 'Championnat National', 3, 'Aubagne', 'AUB', 53, 4000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Aubagne', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('fra-nat-bourgperonnas', 'France', 'Championnat National', 3, 'Bourg-Péronnas', 'BOU', 53, 4000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Bourg-Péronnas', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coupe de France', 'Not listed', 'Estimated gameplay profile; official club data unavailable.');

-- Germany - 2. Bundesliga (tier 2)
INSERT IGNORE INTO tb_league
  (id, country, league, tier, club_name, shortname, ovr, transfer_budget, stadium_name, kit_home_style, kit_away_style, kit_third_style, board_expectation, prediction, based_city, reputation_label, founded, nickname, board_culture, supporter_culture, club_status, owner_status, finances, stadium_capacity, training_facilities, youth_facilities, cup_competitions, notable_rivals, transfer_policy)
VALUES
('ger-2bl-herthaberlin', 'Germany', '2. Bundesliga', 2, 'Hertha Berlin', 'HER', 57, 6000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Hertha Berlin', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-2bl-magdeburg', 'Germany', '2. Bundesliga', 2, 'Magdeburg', 'MAG', 57, 6000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Magdeburg', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-2bl-wolfsburg', 'Germany', '2. Bundesliga', 2, 'Wolfsburg', 'WOL', 57, 6000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Wolfsburg', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-2bl-nuernberg', 'Germany', '2. Bundesliga', 2, 'Nürnberg', 'NUR', 57, 6000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Nürnberg', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-2bl-kaiserslautern', 'Germany', '2. Bundesliga', 2, 'Kaiserslautern', 'KAI', 57, 6000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Kaiserslautern', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-2bl-bochum', 'Germany', '2. Bundesliga', 2, 'Bochum', 'BOC', 57, 6000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Bochum', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-2bl-dresden', 'Germany', '2. Bundesliga', 2, 'Dresden', 'DRE', 57, 6000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Dresden', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-2bl-heidenheim', 'Germany', '2. Bundesliga', 2, 'Heidenheim', 'HEI', 57, 6000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Heidenheim', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-2bl-hannover', 'Germany', '2. Bundesliga', 2, 'Hannover', 'HAN', 57, 6000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Hannover', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-2bl-bielefeld', 'Germany', '2. Bundesliga', 2, 'Bielefeld', 'BIE', 57, 6000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Bielefeld', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-2bl-stpauli', 'Germany', '2. Bundesliga', 2, 'St. Pauli', 'STP', 57, 6000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'St. Pauli', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-2bl-darmstadt', 'Germany', '2. Bundesliga', 2, 'Darmstadt', 'DAR', 57, 6000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Darmstadt', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-2bl-braunschweig', 'Germany', '2. Bundesliga', 2, 'Braunschweig', 'BRA', 57, 6000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Braunschweig', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-2bl-holsteinkiel', 'Germany', '2. Bundesliga', 2, 'Holstein Kiel', 'HOL', 57, 6000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Holstein Kiel', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-2bl-energiecottbus', 'Germany', '2. Bundesliga', 2, 'Energie Cottbus', 'ENE', 57, 6000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Energie Cottbus', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-2bl-osnabrueck', 'Germany', '2. Bundesliga', 2, 'Osnabrück', 'OSN', 57, 6000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Osnabrück', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-2bl-greutherfuerth', 'Germany', '2. Bundesliga', 2, 'Greuther Fürth', 'GRE', 57, 6000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Greuther Fürth', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-2bl-karlsruhersc', 'Germany', '2. Bundesliga', 2, 'Karlsruher SC', 'KAR', 57, 6000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Karlsruher SC', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.');

-- Germany - 3. Liga (tier 3)
INSERT IGNORE INTO tb_league
  (id, country, league, tier, club_name, shortname, ovr, transfer_budget, stadium_name, kit_home_style, kit_away_style, kit_third_style, board_expectation, prediction, based_city, reputation_label, founded, nickname, board_culture, supporter_culture, club_status, owner_status, finances, stadium_capacity, training_facilities, youth_facilities, cup_competitions, notable_rivals, transfer_policy)
VALUES
('ger-3l-viktoriakoeln', 'Germany', '3. Liga', 3, 'Viktoria Köln', 'VIK', 53, 4000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Viktoria Köln', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-3l-duisburg', 'Germany', '3. Liga', 3, 'Duisburg', 'DUI', 53, 4000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Duisburg', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-3l-rwe', 'Germany', '3. Liga', 3, 'RWE', 'RWE', 53, 4000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'RWE', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-3l-alemanniaaachen', 'Germany', '3. Liga', 3, 'Alemannia Aachen', 'ALE', 53, 4000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Alemannia Aachen', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-3l-1fcsaarbrucken', 'Germany', '3. Liga', 3, '1. FC Saarbrücken', '1FC', 53, 4000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, '1. FC Saarbrücken', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-3l-tsg1899hoffenheimii', 'Germany', '3. Liga', 3, 'TSG 1899 Hoffenheim II', 'TSG', 53, 4000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'TSG 1899 Hoffenheim II', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-3l-ingolstadt', 'Germany', '3. Liga', 3, 'Ingolstadt', 'ING', 53, 4000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Ingolstadt', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-3l-wehenwiesbaden', 'Germany', '3. Liga', 3, 'Wehen Wiesbaden', 'WEH', 53, 4000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Wehen Wiesbaden', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-3l-rostock', 'Germany', '3. Liga', 3, 'Rostock', 'ROS', 53, 4000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Rostock', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-3l-svwaldhofmannheim', 'Germany', '3. Liga', 3, 'SV Waldhof Mannheim', 'SVW', 53, 4000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'SV Waldhof Mannheim', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-3l-fortunaduesseldorfii', 'Germany', '3. Liga', 3, 'Fortuna Düsseldorf II', 'FOR', 53, 4000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Fortuna Düsseldorf II', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-3l-preussenmunster', 'Germany', '3. Liga', 3, 'Preußen Münster', 'PRE', 53, 4000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Preußen Münster', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-3l-stuttgartii', 'Germany', '3. Liga', 3, 'Stuttgart II', 'STU', 53, 4000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Stuttgart II', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-3l-scverl', 'Germany', '3. Liga', 3, 'SC Verl', 'SCV', 53, 4000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'SC Verl', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-3l-meppen', 'Germany', '3. Liga', 3, 'Meppen', 'MEP', 53, 4000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Meppen', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-3l-regensburg', 'Germany', '3. Liga', 3, 'Regensburg', 'REG', 53, 4000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Regensburg', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-3l-sgsonnenhofgrossaspach', 'Germany', '3. Liga', 3, 'SG Sonnenhof Großaspach', 'SGS', 53, 4000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'SG Sonnenhof Großaspach', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-3l-wuerzburgerkickers', 'Germany', '3. Liga', 3, 'Würzburger Kickers', 'WUR', 53, 4000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Würzburger Kickers', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-3l-fortunakoeln', 'Germany', '3. Liga', 3, 'Fortuna Köln', 'FOR', 53, 4000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Fortuna Köln', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ger-3l-tsvhavelse', 'Germany', '3. Liga', 3, 'TSV Havelse', 'TSV', 53, 4000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'TSV Havelse', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'DFB-Pokal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.');

COMMIT;
