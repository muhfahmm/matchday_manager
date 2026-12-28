USE db_matchday_manager;

START TRANSACTION;

UPDATE tb_league
SET
  club_name = CASE id
    WHEN 'por-pl-alverca' THEN 'F.C. Alverca'
    WHEN 'por-pl-estorilpraia' THEN 'Estoril'
    WHEN 'por-pl-estreladaamadora' THEN 'Estrela Amadora'
    WHEN 'por-pl-nacional' THEN 'C.D. Nacional'
    WHEN 'por-pl-vitoriadeguimaraes' THEN 'Guimarães'
    WHEN 'rou-l1-argespitesti' THEN 'FC Argeș Pitești'
    WHEN 'rou-l1-csikszeredamiercureaciuc' THEN 'Csíkszereda'
    WHEN 'rou-l1-sepsiosksfantugheorghe' THEN 'Sepsi OSK'
    WHEN 'rou-l1-universitateacraiova' THEN 'U Craiova'
    WHEN 'sco-sp-heartofmidlothian' THEN 'Hearts'
    WHEN 'sco-sp-stjohnstone' THEN 'St. Johnstone'
    WHEN 'sco-sp-stmirren' THEN 'St. Mirren'
    WHEN 'srb-spl-redstarbelgrade' THEN 'Red Star'
    WHEN 'srb-spl-imt' THEN 'FK IMT'
    WHEN 'srb-spl-macva' THEN 'FK Mačva Šabac'
    WHEN 'srb-spl-mladost' THEN 'Mladost Lučani'
    WHEN 'srb-spl-radnik' THEN 'Radnik Surdulica'
    WHEN 'srb-spl-zeleznicar' THEN 'FK Železničar Pančevo'
    WHEN 'svk-sf-komarno' THEN 'KFC Komárno'
    WHEN 'svk-sf-zemplinmichalovce' THEN 'Michalovce'
    WHEN 'slo-prv-brinjegrosuplje' THEN 'Brinje'
    WHEN 'slo-prv-nafta1903' THEN 'Nafta Lendava'
    WHEN 'esp-ll-athleticbilbao' THEN 'Bilbao'
    WHEN 'esp-ll-celtavigo' THEN 'Celta'
    WHEN 'esp-ll-deportivoacoruna' THEN 'Deportivo'
    WHEN 'esp-ll-rayovallecano' THEN 'Rayo'
    WHEN 'esp-ll-realbetis' THEN 'Betis'
    WHEN 'esp-ll-realmadrid' THEN 'Madrid'
    WHEN 'swe-all-bkhacken' THEN 'Häcken'
    WHEN 'swe-all-djurgardensif' THEN 'Djurgården'
    WHEN 'swe-all-halmstadsbk' THEN 'Halmstads'
    WHEN 'swe-all-hammarbyif' THEN 'Hammarby'
    WHEN 'swe-all-ifbrommapojkarna' THEN 'Brommapojkarna'
    WHEN 'swe-all-ifelfsborg' THEN 'Elfsborg'
    WHEN 'swe-all-ifkgoteborg' THEN 'Göteborg'
    WHEN 'swe-all-iksirius' THEN 'Sirius'
    WHEN 'swe-all-kalmarff' THEN 'Kalmar'
    WHEN 'swe-all-malmoff' THEN 'Malmö'
    WHEN 'swe-all-mjallbyaif' THEN 'Mjällby'
    WHEN 'sui-ssl-grasshopper' THEN 'Grasshoppers'
    WHEN 'sui-ssl-lausannesport' THEN 'Lausanne'
    WHEN 'sui-ssl-luzern' THEN 'Lucerne'
    WHEN 'tur-sl-amed' THEN 'Amed SK'
    WHEN 'tur-sl-basaksehir' THEN 'Istanbul BB'
    WHEN 'por-lp2-torreense' THEN 'S.C.U. Torreense'
    WHEN 'sui-ssl-zurich' THEN 'Zurich'
    ELSE club_name
  END,
  shortname = CASE id
    WHEN 'por-pl-alverca' THEN 'FCA'
    WHEN 'por-pl-estorilpraia' THEN 'EST'
    WHEN 'por-pl-estreladaamadora' THEN 'EST'
    WHEN 'por-pl-nacional' THEN 'CDN'
    WHEN 'por-pl-vitoriadeguimaraes' THEN 'GUI'
    WHEN 'rou-l1-argespitesti' THEN 'FCA'
    WHEN 'rou-l1-csikszeredamiercureaciuc' THEN 'CSI'
    WHEN 'rou-l1-sepsiosksfantugheorghe' THEN 'SEP'
    WHEN 'rou-l1-universitateacraiova' THEN 'UCR'
    WHEN 'sco-sp-heartofmidlothian' THEN 'HEA'
    WHEN 'sco-sp-stjohnstone' THEN 'STJ'
    WHEN 'sco-sp-stmirren' THEN 'STM'
    WHEN 'srb-spl-redstarbelgrade' THEN 'RED'
    WHEN 'srb-spl-imt' THEN 'FKI'
    WHEN 'srb-spl-macva' THEN 'FKM'
    WHEN 'srb-spl-mladost' THEN 'MLA'
    WHEN 'srb-spl-radnik' THEN 'RAD'
    WHEN 'srb-spl-zeleznicar' THEN 'FKZ'
    WHEN 'svk-sf-komarno' THEN 'KFC'
    WHEN 'svk-sf-zemplinmichalovce' THEN 'MIC'
    WHEN 'slo-prv-brinjegrosuplje' THEN 'BRI'
    WHEN 'slo-prv-nafta1903' THEN 'NAF'
    WHEN 'esp-ll-athleticbilbao' THEN 'BIL'
    WHEN 'esp-ll-celtavigo' THEN 'CEL'
    WHEN 'esp-ll-deportivoacoruna' THEN 'DEP'
    WHEN 'esp-ll-rayovallecano' THEN 'RAY'
    WHEN 'esp-ll-realbetis' THEN 'BET'
    WHEN 'esp-ll-realmadrid' THEN 'MAD'
    WHEN 'swe-all-bkhacken' THEN 'HAC'
    WHEN 'swe-all-djurgardensif' THEN 'DJU'
    WHEN 'swe-all-halmstadsbk' THEN 'HAL'
    WHEN 'swe-all-hammarbyif' THEN 'HAM'
    WHEN 'swe-all-ifbrommapojkarna' THEN 'BRO'
    WHEN 'swe-all-ifelfsborg' THEN 'ELF'
    WHEN 'swe-all-ifkgoteborg' THEN 'GOT'
    WHEN 'swe-all-iksirius' THEN 'SIR'
    WHEN 'swe-all-kalmarff' THEN 'KAL'
    WHEN 'swe-all-malmoff' THEN 'MAL'
    WHEN 'swe-all-mjallbyaif' THEN 'MJA'
    WHEN 'sui-ssl-grasshopper' THEN 'GRA'
    WHEN 'sui-ssl-lausannesport' THEN 'LAU'
    WHEN 'sui-ssl-luzern' THEN 'LUC'
    WHEN 'tur-sl-amed' THEN 'AME'
    WHEN 'tur-sl-basaksehir' THEN 'IST'
    WHEN 'por-lp2-torreense' THEN 'SCU'
    WHEN 'sui-ssl-zurich' THEN 'ZUR'
    ELSE shortname
  END,
  nickname = CASE id
    WHEN 'por-pl-alverca' THEN 'F.C. Alverca'
    WHEN 'por-pl-estorilpraia' THEN 'Estoril'
    WHEN 'por-pl-estreladaamadora' THEN 'Estrela Amadora'
    WHEN 'por-pl-nacional' THEN 'C.D. Nacional'
    WHEN 'por-pl-vitoriadeguimaraes' THEN 'Guimarães'
    WHEN 'rou-l1-argespitesti' THEN 'FC Argeș Pitești'
    WHEN 'rou-l1-csikszeredamiercureaciuc' THEN 'Csíkszereda'
    WHEN 'rou-l1-sepsiosksfantugheorghe' THEN 'Sepsi OSK'
    WHEN 'rou-l1-universitateacraiova' THEN 'U Craiova'
    WHEN 'sco-sp-heartofmidlothian' THEN 'Hearts'
    WHEN 'sco-sp-stjohnstone' THEN 'St. Johnstone'
    WHEN 'sco-sp-stmirren' THEN 'St. Mirren'
    WHEN 'srb-spl-redstarbelgrade' THEN 'Red Star'
    WHEN 'srb-spl-imt' THEN 'FK IMT'
    WHEN 'srb-spl-macva' THEN 'FK Mačva Šabac'
    WHEN 'srb-spl-mladost' THEN 'Mladost Lučani'
    WHEN 'srb-spl-radnik' THEN 'Radnik Surdulica'
    WHEN 'srb-spl-zeleznicar' THEN 'FK Železničar Pančevo'
    WHEN 'svk-sf-komarno' THEN 'KFC Komárno'
    WHEN 'svk-sf-zemplinmichalovce' THEN 'Michalovce'
    WHEN 'slo-prv-brinjegrosuplje' THEN 'Brinje'
    WHEN 'slo-prv-nafta1903' THEN 'Nafta Lendava'
    WHEN 'esp-ll-athleticbilbao' THEN 'Bilbao'
    WHEN 'esp-ll-celtavigo' THEN 'Celta'
    WHEN 'esp-ll-deportivoacoruna' THEN 'Deportivo'
    WHEN 'esp-ll-rayovallecano' THEN 'Rayo'
    WHEN 'esp-ll-realbetis' THEN 'Betis'
    WHEN 'esp-ll-realmadrid' THEN 'Madrid'
    WHEN 'swe-all-bkhacken' THEN 'Häcken'
    WHEN 'swe-all-djurgardensif' THEN 'Djurgården'
    WHEN 'swe-all-halmstadsbk' THEN 'Halmstads'
    WHEN 'swe-all-hammarbyif' THEN 'Hammarby'
    WHEN 'swe-all-ifbrommapojkarna' THEN 'Brommapojkarna'
    WHEN 'swe-all-ifelfsborg' THEN 'Elfsborg'
    WHEN 'swe-all-ifkgoteborg' THEN 'Göteborg'
    WHEN 'swe-all-iksirius' THEN 'Sirius'
    WHEN 'swe-all-kalmarff' THEN 'Kalmar'
    WHEN 'swe-all-malmoff' THEN 'Malmö'
    WHEN 'swe-all-mjallbyaif' THEN 'Mjällby'
    WHEN 'sui-ssl-grasshopper' THEN 'Grasshoppers'
    WHEN 'sui-ssl-lausannesport' THEN 'Lausanne'
    WHEN 'sui-ssl-luzern' THEN 'Lucerne'
    WHEN 'tur-sl-amed' THEN 'Amed SK'
    WHEN 'tur-sl-basaksehir' THEN 'Istanbul BB'
    WHEN 'por-lp2-torreense' THEN 'S.C.U. Torreense'
    WHEN 'sui-ssl-zurich' THEN 'Zurich'
    ELSE nickname
  END
WHERE id IN (
  'por-pl-alverca',
  'por-pl-estorilpraia',
  'por-pl-estreladaamadora',
  'por-pl-nacional',
  'por-pl-vitoriadeguimaraes',
  'rou-l1-argespitesti',
  'rou-l1-csikszeredamiercureaciuc',
  'rou-l1-sepsiosksfantugheorghe',
  'rou-l1-universitateacraiova',
  'sco-sp-heartofmidlothian',
  'sco-sp-stjohnstone',
  'sco-sp-stmirren',
  'srb-spl-redstarbelgrade',
  'srb-spl-imt',
  'srb-spl-macva',
  'srb-spl-mladost',
  'srb-spl-radnik',
  'srb-spl-zeleznicar',
  'svk-sf-komarno',
  'svk-sf-zemplinmichalovce',
  'slo-prv-brinjegrosuplje',
  'slo-prv-nafta1903',
  'esp-ll-athleticbilbao',
  'esp-ll-celtavigo',
  'esp-ll-deportivoacoruna',
  'esp-ll-rayovallecano',
  'esp-ll-realbetis',
  'esp-ll-realmadrid',
  'swe-all-bkhacken',
  'swe-all-djurgardensif',
  'swe-all-halmstadsbk',
  'swe-all-hammarbyif',
  'swe-all-ifbrommapojkarna',
  'swe-all-ifelfsborg',
  'swe-all-ifkgoteborg',
  'swe-all-iksirius',
  'swe-all-kalmarff',
  'swe-all-malmoff',
  'swe-all-mjallbyaif',
  'sui-ssl-grasshopper',
  'sui-ssl-lausannesport',
  'sui-ssl-luzern',
  'tur-sl-amed',
  'tur-sl-basaksehir',
  'por-lp2-torreense',
  'sui-ssl-zurich'
);

-- Portugal - Liga Portugal 2 (tier 2)
INSERT IGNORE INTO tb_league
  (id, country, league, tier, club_name, shortname, ovr, transfer_budget, stadium_name, kit_home_style, kit_away_style, kit_third_style, board_expectation, prediction, based_city, reputation_label, founded, nickname, board_culture, supporter_culture, club_status, owner_status, finances, stadium_capacity, training_facilities, youth_facilities, cup_competitions, notable_rivals, transfer_policy)
VALUES
('por-lp2-lusitanialourosa', 'Portugal', 'Liga Portugal 2', 2, 'Lusitânia Lourosa', 'LUS', 57, 6000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Lusitânia Lourosa', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('por-lp2-slbenficab', 'Portugal', 'Liga Portugal 2', 2, 'S.L. Benfica B', 'SLB', 57, 6000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'S.L. Benfica B', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('por-lp2-sportingcpb', 'Portugal', 'Liga Portugal 2', 2, 'Sporting CP B', 'SPO', 57, 6000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Sporting CP B', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('por-lp2-penafiel', 'Portugal', 'Liga Portugal 2', 2, 'Penafiel', 'PEN', 57, 6000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Penafiel', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('por-lp2-academica', 'Portugal', 'Liga Portugal 2', 2, 'Académica', 'ACA', 57, 6000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Académica', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('por-lp2-portimonense', 'Portugal', 'Liga Portugal 2', 2, 'Portimonense', 'POR', 57, 6000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Portimonense', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('por-lp2-tondela', 'Portugal', 'Liga Portugal 2', 2, 'Tondela', 'TON', 57, 6000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Tondela', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('por-lp2-farense', 'Portugal', 'Liga Portugal 2', 2, 'Farense', 'FAR', 57, 6000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Farense', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('por-lp2-udleiria', 'Portugal', 'Liga Portugal 2', 2, 'U.D. Leiria', 'UDL', 57, 6000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'U.D. Leiria', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('por-lp2-vizela', 'Portugal', 'Liga Portugal 2', 2, 'Vizela', 'VIZ', 57, 6000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Vizela', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('por-lp2-avs', 'Portugal', 'Liga Portugal 2', 2, 'AVS', 'AVS', 57, 6000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'AVS', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('por-lp2-leixoessc', 'Portugal', 'Liga Portugal 2', 2, 'Leixões S.C.', 'LEI', 57, 6000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Leixões S.C.', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('por-lp2-felgueiras', 'Portugal', 'Liga Portugal 2', 2, 'Felgueiras', 'FEL', 57, 6000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Felgueiras', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('por-lp2-portob', 'Portugal', 'Liga Portugal 2', 2, 'Porto B', 'POR', 57, 6000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Porto B', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('por-lp2-chaves', 'Portugal', 'Liga Portugal 2', 2, 'Chaves', 'CHA', 57, 6000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Chaves', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('por-lp2-amarante', 'Portugal', 'Liga Portugal 2', 2, 'Amarante', 'AMA', 57, 6000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Amarante', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('por-lp2-feirense', 'Portugal', 'Liga Portugal 2', 2, 'Feirense', 'FEI', 57, 6000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Feirense', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Taça de Portugal', 'Not listed', 'Estimated gameplay profile; official club data unavailable.');

-- Spain - Segunda División (tier 2)
INSERT IGNORE INTO tb_league
  (id, country, league, tier, club_name, shortname, ovr, transfer_budget, stadium_name, kit_home_style, kit_away_style, kit_third_style, board_expectation, prediction, based_city, reputation_label, founded, nickname, board_culture, supporter_culture, club_status, owner_status, finances, stadium_capacity, training_facilities, youth_facilities, cup_competitions, notable_rivals, transfer_policy)
VALUES
('esp-sd-castellon', 'Spain', 'Segunda División', 2, 'Castellón', 'CAS', 57, 6000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Castellón', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Copa del Rey', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('esp-sd-almeria', 'Spain', 'Segunda División', 2, 'Almería', 'ALM', 57, 6000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Almería', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Copa del Rey', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('esp-sd-burgos', 'Spain', 'Segunda División', 2, 'Burgos', 'BUR', 57, 6000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Burgos', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Copa del Rey', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('esp-sd-eibar', 'Spain', 'Segunda División', 2, 'Eibar', 'EIB', 57, 6000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Eibar', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Copa del Rey', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('esp-sd-mallorca', 'Spain', 'Segunda División', 2, 'Mallorca', 'MAL', 57, 6000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Mallorca', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Copa del Rey', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('esp-sd-granada', 'Spain', 'Segunda División', 2, 'Granada', 'GRA', 57, 6000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Granada', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Copa del Rey', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('esp-sd-girona', 'Spain', 'Segunda División', 2, 'Girona', 'GIR', 57, 6000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Girona', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Copa del Rey', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('esp-sd-cordoba', 'Spain', 'Segunda División', 2, 'Córdoba', 'COR', 57, 6000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Córdoba', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Copa del Rey', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('esp-sd-valladolid', 'Spain', 'Segunda División', 2, 'Valladolid', 'VAL', 57, 6000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Valladolid', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Copa del Rey', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('esp-sd-gijon', 'Spain', 'Segunda División', 2, 'Gijón', 'GIJ', 57, 6000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Gijón', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Copa del Rey', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('esp-sd-laspalmas', 'Spain', 'Segunda División', 2, 'Las Palmas', 'LAS', 57, 6000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Las Palmas', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Copa del Rey', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('esp-sd-realoviedo', 'Spain', 'Segunda División', 2, 'Real Oviedo', 'REA', 57, 6000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Real Oviedo', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Copa del Rey', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('esp-sd-sabadell', 'Spain', 'Segunda División', 2, 'Sabadell', 'SAB', 57, 6000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Sabadell', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Copa del Rey', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('esp-sd-tenerife', 'Spain', 'Segunda División', 2, 'Tenerife', 'TEN', 57, 6000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Tenerife', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Copa del Rey', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('esp-sd-eldense', 'Spain', 'Segunda División', 2, 'Eldense', 'ELD', 57, 6000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Eldense', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Copa del Rey', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('esp-sd-fcandorra', 'Spain', 'Segunda División', 2, 'FC Andorra', 'FCA', 57, 6000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'FC Andorra', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Copa del Rey', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('esp-sd-leganes', 'Spain', 'Segunda División', 2, 'Leganés', 'LEG', 57, 6000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Leganés', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Copa del Rey', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('esp-sd-albacete', 'Spain', 'Segunda División', 2, 'Albacete', 'ALB', 57, 6000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Albacete', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Copa del Rey', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('esp-sd-realsociedadb', 'Spain', 'Segunda División', 2, 'Real Sociedad B', 'REA', 57, 6000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Real Sociedad B', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Copa del Rey', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('esp-sd-celtavigob', 'Spain', 'Segunda División', 2, 'Celta Vigo B', 'CEL', 57, 6000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Celta Vigo B', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Copa del Rey', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('esp-sd-cadiz', 'Spain', 'Segunda División', 2, 'Cádiz', 'CAD', 57, 6000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Cádiz', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Copa del Rey', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('esp-sd-adceutafc', 'Spain', 'Segunda División', 2, 'AD Ceuta FC', 'ADC', 57, 6000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'AD Ceuta FC', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Copa del Rey', 'Not listed', 'Estimated gameplay profile; official club data unavailable.');

COMMIT;
