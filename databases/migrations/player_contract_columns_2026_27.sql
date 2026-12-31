-- One-time migration for installations that still use player_contracts.
-- New installations declare these fields directly on tb_players in root.sql.
ALTER TABLE tb_players
  ADD COLUMN contract_expires_at DATE DEFAULT NULL,
  ADD COLUMN contract_source ENUM('transfermarkt_2026_27', 'renewed') NULL DEFAULT NULL,
  ADD COLUMN contract_years TINYINT UNSIGNED NOT NULL DEFAULT 3,
  ADD COLUMN weekly_wage_eur BIGINT DEFAULT NULL,
  ADD COLUMN release_clause_eur BIGINT DEFAULT NULL,
  ADD COLUMN sell_on_pct DECIMAL(5,2) DEFAULT NULL,
  ADD COLUMN appearance_bonus_eur BIGINT DEFAULT NULL,
  ADD COLUMN source_url VARCHAR(512) DEFAULT NULL,
  ADD COLUMN verified_at DATE DEFAULT NULL;

UPDATE tb_players AS player
LEFT JOIN player_contracts AS contract ON contract.player_id = player.id
SET player.contract_expires_at =
      COALESCE(player.contract_expires_at, contract.contract_expires_at),
    player.contract_source = COALESCE(
      player.contract_source,
      CASE
        WHEN contract.contract_source IN ('transfermarkt_2026_27', 'renewed')
          THEN contract.contract_source
        ELSE NULL
      END
    ),
    player.weekly_wage_eur =
      COALESCE(player.weekly_wage_eur, contract.weekly_wage_eur, player.wage),
    player.release_clause_eur =
      COALESCE(player.release_clause_eur, contract.release_clause_eur),
    player.sell_on_pct =
      COALESCE(player.sell_on_pct, contract.sell_on_pct),
    player.appearance_bonus_eur =
      COALESCE(player.appearance_bonus_eur, contract.appearance_bonus_eur),
    player.source_url =
      COALESCE(player.source_url, contract.source_url),
    player.verified_at =
      COALESCE(player.verified_at, contract.verified_at);

DROP TABLE IF EXISTS player_contracts;
DROP TABLE IF EXISTS seed_meta;
