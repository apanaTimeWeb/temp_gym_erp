// RESPONSIBILITY: Provides deterministic, idempotent transactional seed helper for messaging-center harness (Rules 0G-B, 55, Gate 8).
// FLOW: Standalone harness -> seedCommunicationMessagingCenter(dataSource, gymId) -> INSERT ON CONFLICT DO NOTHING.

import type { DataSource } from 'typeorm';

/** Fixed deterministic UUID owned by the messaging-center harness seed. */
export const MESSAGE_SEED_IDS = Object.freeze({
  SAMPLE_MESSAGE_ID: '99000000-0000-4000-8000-000000001601',
} as const);

/**
 * Seeds one deterministic QUEUED in-app message linked to an existing platform_gyms UUID.
 * @param dataSource - Initialized disposable MASTER_DB PostgreSQL DataSource.
 * @param gymId - Existing active platform_gyms UUID.
 */
export async function seedCommunicationMessagingCenter(
  dataSource: DataSource,
  gymId: string,
): Promise<void> {
  await dataSource.transaction(async (manager) => {
    await manager.query(
      `INSERT INTO "platform_messages" (
         "id", "gym_id", "channel", "recipient", "subject", "body", "status", "scheduled_at", "sent_at"
       ) VALUES ($1, $2, 'IN_APP'::"plat_msg_channel_enum", $3, $4, $5, 'QUEUED'::"plat_msg_status_enum", NULL, NULL)
       ON CONFLICT ("id") DO NOTHING`,
      [
        MESSAGE_SEED_IDS.SAMPLE_MESSAGE_ID,
        gymId,
        gymId,
        'Harness Seed Welcome Notice',
        'Deterministic queued message for disposable harness verification.',
      ],
    );
  });
}
