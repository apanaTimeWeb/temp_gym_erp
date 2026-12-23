// RESPONSIBILITY: Provides deterministic, idempotent transactional seed helper for standalone broadcasts tests (Rules 0G-B, 55, Gate 8).
// FLOW: Standalone harness / local verification -> seedCommunicationBroadcastsCampaigns(dataSource) -> idempotent INSERT ON CONFLICT DO NOTHING.

import type { DataSource } from 'typeorm';

/** Fixed deterministic UUIDs owned exclusively by the broadcasts-campaigns harness seed. */
export const BROADCAST_SEED_IDS = Object.freeze({
  SAMPLE_BROADCAST_ID: '99000000-0000-4000-8000-000000001501',
} as const);

/**
 * Seeds one deterministic draft broadcast row inside a transaction without duplicating existing data.
 * @param dataSource - Initialized disposable MASTER_DB PostgreSQL DataSource.
 * @returns Promise resolving after transaction commit.
 */
export async function seedCommunicationBroadcastsCampaigns(dataSource: DataSource): Promise<void> {
  await dataSource.transaction(async (manager) => {
    await manager.query(
      `INSERT INTO "platform_broadcasts" (
         "id", "title", "body", "channel", "status", "audience", "target_gym_ids", "scheduled_at", "sent_at"
       ) VALUES ($1, $2, $3, 'IN_APP', 'DRAFT', 'ALL_TENANTS', '[]'::jsonb, NULL, NULL)
       ON CONFLICT ("id") DO NOTHING`,
      [
        BROADCAST_SEED_IDS.SAMPLE_BROADCAST_ID,
        'Harness Seed Maintenance Notice',
        'Deterministic draft broadcast for offline/disposable harness tests.',
      ],
    );
  });
}
