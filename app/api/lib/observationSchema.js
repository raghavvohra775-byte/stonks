export async function ensureObservationTables(conn) {
  await conn.query(`
    CREATE TABLE IF NOT EXISTS stock_observations (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      user_id BIGINT UNSIGNED NOT NULL,
      symbol VARCHAR(20) NOT NULL,
      thesis VARCHAR(500) NOT NULL,
      start_price DECIMAL(14, 2) NOT NULL,
      started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      end_at DATETIME NOT NULL,
      status ENUM('active', 'completed') NOT NULL DEFAULT 'active',
      PRIMARY KEY (id),
      KEY idx_observations_user_status (user_id, status),
      CONSTRAINT fk_observations_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  await conn.query(`
    CREATE TABLE IF NOT EXISTS observation_snapshots (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      observation_id BIGINT UNSIGNED NOT NULL,
      price DECIMAL(14, 2) NOT NULL,
      recorded_on DATE NOT NULL,
      recorded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_observation_snapshot_time (observation_id, recorded_at),
      CONSTRAINT fk_observation_snapshot FOREIGN KEY (observation_id) REFERENCES stock_observations (id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  const [oldIndex] = await conn.query("SHOW INDEX FROM observation_snapshots WHERE Key_name = 'uq_observation_daily_snapshot'");
  if (oldIndex.length) {
    await conn.query('ALTER TABLE observation_snapshots DROP FOREIGN KEY fk_observation_snapshot');
    await conn.query('ALTER TABLE observation_snapshots DROP INDEX uq_observation_daily_snapshot');
    await conn.query('ALTER TABLE observation_snapshots ADD UNIQUE KEY uq_observation_snapshot_time (observation_id, recorded_at)');
    await conn.query('ALTER TABLE observation_snapshots ADD CONSTRAINT fk_observation_snapshot FOREIGN KEY (observation_id) REFERENCES stock_observations (id) ON DELETE CASCADE');
  }
}
