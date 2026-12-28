-- Add database-backed qualification flags and seed the provided UCL roster.
USE db_matchday_manager;

SET @migration_ddl = IF(
  (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tb_league' AND COLUMN_NAME = 'ucl') = 0,
  'ALTER TABLE tb_league ADD COLUMN ucl BOOLEAN NOT NULL DEFAULT FALSE',
  'SELECT 1'
);
PREPARE migration_stmt FROM @migration_ddl;
EXECUTE migration_stmt;
DEALLOCATE PREPARE migration_stmt;

SET @migration_ddl = IF(
  (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tb_league' AND COLUMN_NAME = 'uel') = 0,
  'ALTER TABLE tb_league ADD COLUMN uel BOOLEAN NOT NULL DEFAULT FALSE',
  'SELECT 1'
);
PREPARE migration_stmt FROM @migration_ddl;
EXECUTE migration_stmt;
DEALLOCATE PREPARE migration_stmt;

SET @migration_ddl = IF(
  (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tb_league' AND COLUMN_NAME = 'uecl') = 0,
  'ALTER TABLE tb_league ADD COLUMN uecl BOOLEAN NOT NULL DEFAULT FALSE',
  'SELECT 1'
);
PREPARE migration_stmt FROM @migration_ddl;
EXECUTE migration_stmt;
DEALLOCATE PREPARE migration_stmt;

UPDATE tb_league
SET ucl = TRUE
WHERE id IN (
  'fra-l1-parissaintgermain',
  'eng-epl-avl',
  'eng-epl-ars',
  'eng-epl-mci',
  'eng-epl-mun',
  'eng-epl-liv',
  'ita-sa-intermilan',
  'ita-sa-napoli',
  'ita-sa-roma',
  'ita-sa-como',
  'esp-ll-barcelona',
  'esp-ll-realmadrid',
  'esp-ll-villarreal',
  'esp-ll-atleticomadrid',
  'esp-ll-realbetis',
  'ger-bl-bayernmunich',
  'ger-bl-borussiadortmund',
  'ger-bl-rbleipzig',
  'ger-bl-vfbstuttgart',
  'fra-l1-lens',
  'fra-l1-lille',
  'ned-ered-psv',
  'ned-ered-feyenoord',
  'por-pl-porto',
  'por-pl-sportingcp',
  'bel-bpl-clubbrugge',
  'cze-cfl-skslaviaprague',
  'tur-sl-galatasaray',
  'ukr-upl-shakhtardonetsk',
  'gre-gr-aekathens',
  'aut-ab-lask',
  'nor-el-viking',
  'svk-sf-slovanbratislava',
  'aze-az-sabah',
  'tur-sl-fenerbahce',
  'nor-el-bodoglimt'
);

-- Import the new country SQL seeds before running these qualification updates.

UPDATE tb_league
SET uel = TRUE
WHERE id IN (
  'eng-epl-cry',
  'eng-epl-bou',
  'eng-epl-sun',
  'ita-sa-acmilan',
  'ita-sa-juventus',
  'esp-ll-realsociedad',
  'esp-ll-celtavigo',
  'ger-bl-tsghoffenheim',
  'ger-bl-bayerleverkusen',
  'fra-l1-marseille',
  'fra-l1-rennes',
  'ned-ered-az',
  'por-lp2-torreense',
  'sco-sp-celtic',
  'isr-ilp-hapoelbeersheva',
  'cro-hnl-dinamozagreb',
  'slo-prv-celje',
  'bul-fpl-levskisofia',
  'fra-l1-lyon',
  'ned-ered-nec',
  'bel-bpl-unionsaintgilloise',
  'cze-cfl-spartaprague',
  'gre-gr-olympiacos',
  'aut-ab-sturmgraz',
  'hun-nbi-ferencvaros',
  'arm-apl-araratarmenia',
  'cyp-cfd-omonianicosia',
  'cze-cfl-fcviktoriaplzen',
  'nor-el-lillestrom',
  'pol-ek-jagielloniabialystok',
  'aut-ab-redbullsalzburg',
  'bel-bpl-anderlecht',
  'pol-ek-lechpoznan',
  'tur-sl-besiktas',
  'por-pl-benfica',
  'gre-gr-ofi'
);

UPDATE tb_league
SET uecl = TRUE
WHERE id IN (
  'bel-bpl-sinttruiden',
  'tur-sl-trabzonspor',
  'den-dsl-agf',
  'sui-ssl-thun',
  'swe-all-mjallbyaif',
  'srb-spl-redstarbelgrade',
  'rou-l1-universitateacraiova',
  'bul-fpl-cskasofia',
  'kaz-kpl-kairat',
  'ltu-aly-kaunozalgiris',
  'alb-ks-egnatia',
  'geo-el-iberia1999',
  'bih-pl-boracbanjaluka',
  'fin-vl-kups',
  'and-pd-interclubdescaldes',
  'lat-lh-rigafc',
  'gib-gfl-lincolnredimps',
  'ger-bl-scfreiburg',
  'fra-l1-monaco',
  'den-dsl-copenhagen',
  'sco-sp-heartofmidlothian',
  'eng-epl-bha',
  'cro-hnl-hajduksplit',
  'gre-gr-panathinaikos',
  'bel-bpl-gent',
  'nor-el-brann',
  'ita-sa-atalanta',
  'den-dsl-midtjylland',
  'cze-cfl-fkjablonec',
  'den-dsl-nordsjaelland',
  'cyp-cfd-pafosfc',
  'ned-ered-ajax',
  'por-pl-braga',
  'ned-ered-twente',
  'esp-ll-getafe',
  'sui-ssl-lugano'
);
