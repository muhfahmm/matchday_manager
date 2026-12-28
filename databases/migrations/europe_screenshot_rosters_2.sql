USE db_matchday_manager;

START TRANSACTION;

UPDATE tb_league
SET
  club_name = CASE id
    WHEN 'gre-gr-aekifisia' THEN 'A.E. Kifisia F.C.'
    WHEN 'gre-gr-olympiacos' THEN 'Olympiakos'
    WHEN 'gre-gr-volos' THEN 'Volos NFC'
    WHEN 'hun-nbi-etogyor' THEN 'Győri ETO'
    WHEN 'hun-nbi-ferencvaros' THEN 'Ferencvaros'
    WHEN 'hun-nbi-kispesthonved' THEN 'Honved'
    WHEN 'hun-nbi-kisvarda' THEN 'Várda SE'
    WHEN 'hun-nbi-nyiregyhaza' THEN 'Nyíregyháza Spartacus'
    WHEN 'hun-nbi-zalaegerszeg' THEN 'ZTE'
    WHEN 'isr-ilp-maccabitelaviv' THEN 'M. Tel-Aviv'
    WHEN 'isr-ilp-maccabinetanya' THEN 'M. Netanya'
    WHEN 'isr-ilp-maccabipetahtikva' THEN 'M. Petach-Tikva'
    WHEN 'isr-ilp-hapoelpetahtikva' THEN 'Hapoel Petach-Tikva'
    WHEN 'isr-ilp-ironikiryatshmona' THEN 'Kiryat Shmona'
    WHEN 'ita-sa-acmilan' THEN 'Milan'
    WHEN 'ita-sa-intermilan' THEN 'Inter'
    WHEN 'kaz-kpl-altayoskemen' THEN 'Altay'
    WHEN 'kaz-kpl-elimai' THEN 'Yelimay'
    WHEN 'kaz-kpl-atyrau' THEN 'FC Atyrau'
    WHEN 'kaz-kpl-kaspiy' THEN 'FK Kaspi Aktau'
    WHEN 'kaz-kpl-kyzylzhar' THEN 'FC Kyzyl-Zhar SK'
    WHEN 'kaz-kpl-okzhetpes' THEN 'FC Okzhetpes'
    WHEN 'kaz-kpl-zhetysu' THEN 'FC Zhetysu Taldykorgan'
    WHEN 'lat-lh-daugavpils' THEN 'BFC Daugavpils'
    WHEN 'lat-lh-rfs' THEN 'Rīgas FS'
    WHEN 'lat-lh-tukums2000' THEN 'FK Tukums 2000'
    WHEN 'ltu-aly-dziugas' THEN 'FC Džiugas'
    WHEN 'ltu-aly-hegelmann' THEN 'FC Hegelmann'
    WHEN 'ltu-aly-transinvest' THEN 'FK Transinvest'
    WHEN 'ltu-aly-siauliai' THEN 'FA Šiauliai'
    WHEN 'ned-ered-adodenhaag' THEN 'ADO'
    WHEN 'ned-ered-nec' THEN 'NEC'
    WHEN 'ned-ered-peczwolle' THEN 'Zwolle'
    WHEN 'nor-el-fredrikstad' THEN 'Fredrikstad FK'
    WHEN 'nor-el-kfum' THEN 'KFUM-Kameratene'
    WHEN 'nor-el-sarpsborg' THEN 'Sarpsborg 08'
    WHEN 'nor-el-start' THEN 'IK Start'
    WHEN 'pol-ek-gkskatowice' THEN 'Katowice'
    WHEN 'pol-ek-legiawarsaw' THEN 'Legia Warszawa'
    WHEN 'pol-ek-wislakrakow' THEN 'Wisła'
    ELSE club_name
  END,
  shortname = CASE id
    WHEN 'gre-gr-aekifisia' THEN 'AEK'
    WHEN 'gre-gr-olympiacos' THEN 'OLY'
    WHEN 'gre-gr-volos' THEN 'VOL'
    WHEN 'hun-nbi-etogyor' THEN 'GYO'
    WHEN 'hun-nbi-ferencvaros' THEN 'FER'
    WHEN 'hun-nbi-kispesthonved' THEN 'HON'
    WHEN 'hun-nbi-kisvarda' THEN 'VAR'
    WHEN 'hun-nbi-nyiregyhaza' THEN 'NYI'
    WHEN 'hun-nbi-zalaegerszeg' THEN 'ZTE'
    WHEN 'isr-ilp-maccabitelaviv' THEN 'MTE'
    WHEN 'isr-ilp-maccabinetanya' THEN 'MNE'
    WHEN 'isr-ilp-maccabipetahtikva' THEN 'MPE'
    WHEN 'isr-ilp-hapoelpetahtikva' THEN 'HAP'
    WHEN 'isr-ilp-ironikiryatshmona' THEN 'KIR'
    WHEN 'ita-sa-acmilan' THEN 'MIL'
    WHEN 'ita-sa-intermilan' THEN 'INT'
    WHEN 'kaz-kpl-altayoskemen' THEN 'ALT'
    WHEN 'kaz-kpl-elimai' THEN 'YEL'
    WHEN 'kaz-kpl-atyrau' THEN 'FCA'
    WHEN 'kaz-kpl-kaspiy' THEN 'FKK'
    WHEN 'kaz-kpl-kyzylzhar' THEN 'FCK'
    WHEN 'kaz-kpl-okzhetpes' THEN 'FCO'
    WHEN 'kaz-kpl-zhetysu' THEN 'FCZ'
    WHEN 'lat-lh-daugavpils' THEN 'BFC'
    WHEN 'lat-lh-rfs' THEN 'RIG'
    WHEN 'lat-lh-tukums2000' THEN 'FKT'
    WHEN 'ltu-aly-dziugas' THEN 'FCD'
    WHEN 'ltu-aly-hegelmann' THEN 'FCH'
    WHEN 'ltu-aly-transinvest' THEN 'FKT'
    WHEN 'ltu-aly-siauliai' THEN 'FAS'
    WHEN 'ned-ered-adodenhaag' THEN 'ADO'
    WHEN 'ned-ered-nec' THEN 'NEC'
    WHEN 'ned-ered-peczwolle' THEN 'ZWO'
    WHEN 'nor-el-fredrikstad' THEN 'FRE'
    WHEN 'nor-el-kfum' THEN 'KFU'
    WHEN 'nor-el-sarpsborg' THEN 'SAR'
    WHEN 'nor-el-start' THEN 'IKS'
    WHEN 'pol-ek-gkskatowice' THEN 'KAT'
    WHEN 'pol-ek-legiawarsaw' THEN 'LEG'
    WHEN 'pol-ek-wislakrakow' THEN 'WIS'
    ELSE shortname
  END,
  nickname = CASE id
    WHEN 'gre-gr-aekifisia' THEN 'A.E. Kifisia F.C.'
    WHEN 'gre-gr-olympiacos' THEN 'Olympiakos'
    WHEN 'gre-gr-volos' THEN 'Volos NFC'
    WHEN 'hun-nbi-etogyor' THEN 'Győri ETO'
    WHEN 'hun-nbi-ferencvaros' THEN 'Ferencvaros'
    WHEN 'hun-nbi-kispesthonved' THEN 'Honved'
    WHEN 'hun-nbi-kisvarda' THEN 'Várda SE'
    WHEN 'hun-nbi-nyiregyhaza' THEN 'Nyíregyháza Spartacus'
    WHEN 'hun-nbi-zalaegerszeg' THEN 'ZTE'
    WHEN 'isr-ilp-maccabitelaviv' THEN 'M. Tel-Aviv'
    WHEN 'isr-ilp-maccabinetanya' THEN 'M. Netanya'
    WHEN 'isr-ilp-maccabipetahtikva' THEN 'M. Petach-Tikva'
    WHEN 'isr-ilp-hapoelpetahtikva' THEN 'Hapoel Petach-Tikva'
    WHEN 'isr-ilp-ironikiryatshmona' THEN 'Kiryat Shmona'
    WHEN 'ita-sa-acmilan' THEN 'Milan'
    WHEN 'ita-sa-intermilan' THEN 'Inter'
    WHEN 'kaz-kpl-altayoskemen' THEN 'Altay'
    WHEN 'kaz-kpl-elimai' THEN 'Yelimay'
    WHEN 'kaz-kpl-atyrau' THEN 'FC Atyrau'
    WHEN 'kaz-kpl-kaspiy' THEN 'FK Kaspi Aktau'
    WHEN 'kaz-kpl-kyzylzhar' THEN 'FC Kyzyl-Zhar SK'
    WHEN 'kaz-kpl-okzhetpes' THEN 'FC Okzhetpes'
    WHEN 'kaz-kpl-zhetysu' THEN 'FC Zhetysu Taldykorgan'
    WHEN 'lat-lh-daugavpils' THEN 'BFC Daugavpils'
    WHEN 'lat-lh-rfs' THEN 'Rīgas FS'
    WHEN 'lat-lh-tukums2000' THEN 'FK Tukums 2000'
    WHEN 'ltu-aly-dziugas' THEN 'FC Džiugas'
    WHEN 'ltu-aly-hegelmann' THEN 'FC Hegelmann'
    WHEN 'ltu-aly-transinvest' THEN 'FK Transinvest'
    WHEN 'ltu-aly-siauliai' THEN 'FA Šiauliai'
    WHEN 'ned-ered-adodenhaag' THEN 'ADO'
    WHEN 'ned-ered-nec' THEN 'NEC'
    WHEN 'ned-ered-peczwolle' THEN 'Zwolle'
    WHEN 'nor-el-fredrikstad' THEN 'Fredrikstad FK'
    WHEN 'nor-el-kfum' THEN 'KFUM-Kameratene'
    WHEN 'nor-el-sarpsborg' THEN 'Sarpsborg 08'
    WHEN 'nor-el-start' THEN 'IK Start'
    WHEN 'pol-ek-gkskatowice' THEN 'Katowice'
    WHEN 'pol-ek-legiawarsaw' THEN 'Legia Warszawa'
    WHEN 'pol-ek-wislakrakow' THEN 'Wisła'
    ELSE nickname
  END
WHERE id IN (
  'gre-gr-aekifisia',
  'gre-gr-olympiacos',
  'gre-gr-volos',
  'hun-nbi-etogyor',
  'hun-nbi-ferencvaros',
  'hun-nbi-kispesthonved',
  'hun-nbi-kisvarda',
  'hun-nbi-nyiregyhaza',
  'hun-nbi-zalaegerszeg',
  'isr-ilp-maccabitelaviv',
  'isr-ilp-maccabinetanya',
  'isr-ilp-maccabipetahtikva',
  'isr-ilp-hapoelpetahtikva',
  'isr-ilp-ironikiryatshmona',
  'ita-sa-acmilan',
  'ita-sa-intermilan',
  'kaz-kpl-altayoskemen',
  'kaz-kpl-elimai',
  'kaz-kpl-atyrau',
  'kaz-kpl-kaspiy',
  'kaz-kpl-kyzylzhar',
  'kaz-kpl-okzhetpes',
  'kaz-kpl-zhetysu',
  'lat-lh-daugavpils',
  'lat-lh-rfs',
  'lat-lh-tukums2000',
  'ltu-aly-dziugas',
  'ltu-aly-hegelmann',
  'ltu-aly-transinvest',
  'ltu-aly-siauliai',
  'ned-ered-adodenhaag',
  'ned-ered-nec',
  'ned-ered-peczwolle',
  'nor-el-fredrikstad',
  'nor-el-kfum',
  'nor-el-sarpsborg',
  'nor-el-start',
  'pol-ek-gkskatowice',
  'pol-ek-legiawarsaw',
  'pol-ek-wislakrakow'
);

DELETE FROM tb_league WHERE id IN ('kaz-kpl-jenis', 'ltu-aly-riteriai');

-- Kazakhstan - Kazakhstan Premier League (replacement participant)
INSERT IGNORE INTO tb_league
  (id, country, league, tier, club_name, shortname, ovr, transfer_budget, stadium_name, kit_home_style, kit_away_style, kit_third_style, board_expectation, prediction, based_city, reputation_label, founded, nickname, board_culture, supporter_culture, club_status, owner_status, finances, stadium_capacity, training_facilities, youth_facilities, cup_competitions, notable_rivals, transfer_policy)
VALUES
('kaz-kpl-astana1964', 'Kazakhstan', 'Kazakhstan Premier League', 1, 'Astana-1964', 'AST', 62, 14000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Astana', 'Regional', 0, 'Astana-1964', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Kazakhstan Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.');

-- Italy - Serie B (tier 2)
INSERT IGNORE INTO tb_league
  (id, country, league, tier, club_name, shortname, ovr, transfer_budget, stadium_name, kit_home_style, kit_away_style, kit_third_style, board_expectation, prediction, based_city, reputation_label, founded, nickname, board_culture, supporter_culture, club_status, owner_status, finances, stadium_capacity, training_facilities, youth_facilities, cup_competitions, notable_rivals, transfer_policy)
VALUES
('ita-sb-palermo', 'Italy', 'Serie B', 2, 'Palermo', 'PAL', 57, 6000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Palermo', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sb-modena', 'Italy', 'Serie B', 2, 'Modena', 'MOD', 57, 6000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Modena', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sb-mantova1911', 'Italy', 'Serie B', 2, 'Mantova 1911', 'MAN', 57, 6000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Mantova 1911', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sb-avellino', 'Italy', 'Serie B', 2, 'Avellino', 'AVE', 57, 6000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Avellino', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sb-carraresecalcio1908', 'Italy', 'Serie B', 2, 'Carrarese Calcio 1908', 'CAR', 57, 6000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Carrarese Calcio 1908', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sb-ascoli', 'Italy', 'Serie B', 2, 'Ascoli', 'ASC', 57, 6000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Ascoli', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sb-fcsudtirol', 'Italy', 'Serie B', 2, 'FC Südtirol', 'FCS', 57, 6000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'FC Südtirol', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sb-benevento', 'Italy', 'Serie B', 2, 'Benevento', 'BEN', 57, 6000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Benevento', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sb-verona', 'Italy', 'Serie B', 2, 'Verona', 'VER', 57, 6000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Verona', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sb-cesena', 'Italy', 'Serie B', 2, 'Cesena', 'CES', 57, 6000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Cesena', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sb-pisa', 'Italy', 'Serie B', 2, 'Pisa', 'PIS', 57, 6000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Pisa', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sb-cremonese', 'Italy', 'Serie B', 2, 'Cremonese', 'CRE', 57, 6000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Cremonese', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sb-sampdoria', 'Italy', 'Serie B', 2, 'Sampdoria', 'SAM', 57, 6000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Sampdoria', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sb-usarezzo', 'Italy', 'Serie B', 2, 'U.S. Arezzo', 'USA', 57, 6000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'U.S. Arezzo', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sb-uscatanzaro', 'Italy', 'Serie B', 2, 'U.S. Catanzaro', 'USC', 57, 6000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'U.S. Catanzaro', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sb-calciopadova', 'Italy', 'Serie B', 2, 'Calcio Padova', 'CAL', 57, 6000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Calcio Padova', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sb-ssjuvestabia', 'Italy', 'Serie B', 2, 'S.S. Juve Stabia', 'SSJ', 57, 6000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'S.S. Juve Stabia', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sb-entella', 'Italy', 'Serie B', 2, 'Entella', 'ENT', 57, 6000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Entella', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sb-empoli', 'Italy', 'Serie B', 2, 'Empoli', 'EMP', 57, 6000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Empoli', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sb-lrvicenza', 'Italy', 'Serie B', 2, 'LR Vicenza', 'LRV', 57, 6000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'LR Vicenza', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.');

-- Italy - Serie C (tier 3)
INSERT IGNORE INTO tb_league
  (id, country, league, tier, club_name, shortname, ovr, transfer_budget, stadium_name, kit_home_style, kit_away_style, kit_third_style, board_expectation, prediction, based_city, reputation_label, founded, nickname, board_culture, supporter_culture, club_status, owner_status, finances, stadium_capacity, training_facilities, youth_facilities, cup_competitions, notable_rivals, transfer_policy)
VALUES
('ita-sc-unionbrescia', 'Italy', 'Serie C', 3, 'Union Brescia', 'UNI', 53, 4000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Union Brescia', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sc-cittadella', 'Italy', 'Serie C', 3, 'Cittadella', 'CIT', 53, 4000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Cittadella', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sc-trento', 'Italy', 'Serie C', 3, 'Trento', 'TRE', 53, 4000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Trento', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sc-ospitalettofranciacorta', 'Italy', 'Serie C', 3, 'Ospitaletto Franciacorta', 'OSP', 53, 4000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Ospitaletto Franciacorta', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sc-trevisofbc1993', 'Italy', 'Serie C', 3, 'Treviso FBC 1993', 'TRE', 53, 4000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Treviso FBC 1993', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sc-calciolecco', 'Italy', 'Serie C', 3, 'Calcio Lecco', 'CAL', 53, 4000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Calcio Lecco', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sc-arzignano', 'Italy', 'Serie C', 3, 'Arzignano', 'ARZ', 53, 4000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Arzignano', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sc-alcionemilano', 'Italy', 'Serie C', 3, 'Alcione Milano', 'ALC', 53, 4000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Alcione Milano', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sc-acrenate', 'Italy', 'Serie C', 3, 'AC Renate', 'ACR', 53, 4000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'AC Renate', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sc-juventusnextgen', 'Italy', 'Serie C', 3, 'Juventus Next Gen', 'JUV', 53, 4000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Juventus Next Gen', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sc-provercelli', 'Italy', 'Serie C', 3, 'Pro Vercelli', 'PRO', 53, 4000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Pro Vercelli', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sc-uspergolettese', 'Italy', 'Serie C', 3, 'U.S. Pergolettese', 'USP', 53, 4000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'U.S. Pergolettese', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sc-ucalbinoleffe', 'Italy', 'Serie C', 3, 'U.C. AlbinoLeffe', 'UCA', 53, 4000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'U.C. AlbinoLeffe', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sc-novara', 'Italy', 'Serie C', 3, 'Novara', 'NOV', 53, 4000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Novara', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sc-fclumezzane', 'Italy', 'Serie C', 3, 'FC Lumezzane', 'FCL', 53, 4000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'FC Lumezzane', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sc-desenzano', 'Italy', 'Serie C', 3, 'Desenzano', 'DES', 53, 4000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Desenzano', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sc-usfolgorecaratese', 'Italy', 'Serie C', 3, 'U.S. Folgore Caratese', 'USF', 53, 4000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'U.S. Folgore Caratese', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sc-carpi', 'Italy', 'Serie C', 3, 'Carpi', 'CAR', 53, 4000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Carpi', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sc-bellunesi', 'Italy', 'Serie C', 3, 'Bellunesi', 'BEL', 53, 4000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Bellunesi', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ita-sc-gianaerminio', 'Italy', 'Serie C', 3, 'Giana Erminio', 'GIA', 53, 4000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Giana Erminio', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'Coppa Italia', 'Not listed', 'Estimated gameplay profile; official club data unavailable.');

-- Netherlands - Eerste Divisie (tier 2)
INSERT IGNORE INTO tb_league
  (id, country, league, tier, club_name, shortname, ovr, transfer_budget, stadium_name, kit_home_style, kit_away_style, kit_third_style, board_expectation, prediction, based_city, reputation_label, founded, nickname, board_culture, supporter_culture, club_status, owner_status, finances, stadium_capacity, training_facilities, youth_facilities, cup_competitions, notable_rivals, transfer_policy)
VALUES
('ned-eerste-heracles', 'Netherlands', 'Eerste Divisie', 2, 'Heracles', 'HER', 57, 6000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Heracles', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'KNVB Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ned-eerste-nac', 'Netherlands', 'Eerste Divisie', 2, 'NAC', 'NAC', 57, 6000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'NAC', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'KNVB Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ned-eerste-almere', 'Netherlands', 'Eerste Divisie', 2, 'Almere', 'ALM', 57, 6000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Almere', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'KNVB Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ned-eerste-waalwijk', 'Netherlands', 'Eerste Divisie', 2, 'Waalwijk', 'WAA', 57, 6000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Waalwijk', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'KNVB Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ned-eerste-vvv', 'Netherlands', 'Eerste Divisie', 2, 'VVV', 'VVV', 57, 6000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'VVV', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'KNVB Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ned-eerste-roda', 'Netherlands', 'Eerste Divisie', 2, 'Roda', 'ROD', 57, 6000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Roda', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'KNVB Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ned-eerste-fcvolendam', 'Netherlands', 'Eerste Divisie', 2, 'FC Volendam', 'FCV', 57, 6000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'FC Volendam', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'KNVB Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ned-eerste-toposs', 'Netherlands', 'Eerste Divisie', 2, 'TOP Oss', 'TOP', 57, 6000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'TOP Oss', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'KNVB Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ned-eerste-emmen', 'Netherlands', 'Eerste Divisie', 2, 'Emmen', 'EMM', 57, 6000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Emmen', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'KNVB Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ned-eerste-jongajax', 'Netherlands', 'Eerste Divisie', 2, 'Jong Ajax', 'JON', 57, 6000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Jong Ajax', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'KNVB Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ned-eerste-degraafschap', 'Netherlands', 'Eerste Divisie', 2, 'De Graafschap', 'DEG', 57, 6000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'De Graafschap', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'KNVB Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ned-eerste-mvv', 'Netherlands', 'Eerste Divisie', 2, 'MVV', 'MVV', 57, 6000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'MVV', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'KNVB Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ned-eerste-vitesse', 'Netherlands', 'Eerste Divisie', 2, 'Vitesse', 'VIT', 57, 6000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Vitesse', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'KNVB Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ned-eerste-helmond', 'Netherlands', 'Eerste Divisie', 2, 'Helmond', 'HEL', 57, 6000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Helmond', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'KNVB Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ned-eerste-denbosch', 'Netherlands', 'Eerste Divisie', 2, 'Den Bosch', 'DEN', 57, 6000000, 'Not listed', '#15803D', '#F8FAFC', '#F97316', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Den Bosch', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'KNVB Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ned-eerste-jongaz', 'Netherlands', 'Eerste Divisie', 2, 'Jong AZ', 'JON', 57, 6000000, 'Not listed', '#F97316', '#111827', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Jong AZ', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'KNVB Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ned-eerste-jongpsv', 'Netherlands', 'Eerste Divisie', 2, 'Jong PSV', 'JON', 57, 6000000, 'Not listed', '#7C3AED', '#F8FAFC', '#DC2626', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Jong PSV', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'KNVB Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ned-eerste-fceindhoven', 'Netherlands', 'Eerste Divisie', 2, 'FC Eindhoven', 'FCE', 57, 6000000, 'Not listed', '#111827', '#F97316', '#38BDF8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'FC Eindhoven', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'KNVB Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ned-eerste-jongfcutrecht', 'Netherlands', 'Eerste Divisie', 2, 'Jong FC Utrecht', 'JON', 57, 6000000, 'Not listed', '#C8102E', '#F8FAFC', '#1D4ED8', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Jong FC Utrecht', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'KNVB Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.'),
('ned-eerste-dordrecht', 'Netherlands', 'Eerste Divisie', 2, 'Dordrecht', 'DOR', 57, 6000000, 'Not listed', '#1D4ED8', '#FACC15', '#111827', 'Mid-table', 'Domestic league participant', 'Not listed', 'Regional', 0, 'Dordrecht', 'low', 'med', 'Professional', 'Community', 'Okay', 'Not listed', 3, 3, 'KNVB Cup', 'Not listed', 'Estimated gameplay profile; official club data unavailable.');

COMMIT;
