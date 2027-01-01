// RESPONSIBILITY: Provides deterministic, idempotent transactional seed helper for notifications harness (Rules 0G-B, 55, Gate 8).
// FLOW: Standalone harness -> seedCommunicationNotifications(dataSource, userId) -> INSERT ON CONFLICT DO NOTHING.

import type { DataSource } from 'typeorm';

/** Fixed deterministic UUIDs owned by the notifications harness seed. */
export const NOTIFICATION_SEED_IDS = Object.freeze({
  WARNING_UNREAD_ID: '99000000-0000-4000-8000-000000001701',
  INFO_READ_ID: '99000000-0000-4000-8000-000000001702',
  INFO_UNREAD_ID: '99000000-0000-4000-8000-000000001703',
  CRITICAL_UNREAD_ID: '99000000-0000-4000-8000-000000001704',
} as const);

/**
 * Seeds four deterministic platform notifications owned by an existing users.id UUID.
 * @param dataSource - Initialized disposable MASTER_DB PostgreSQL DataSource.
 * @param userId - Existing users.id UUID receiving the seeded inbox items.
 */
export async function seedCommunicationNotifications(
  dataSource: DataSource,
  userId: string,
): Promise<void> {
  await dataSource.transaction(async (manager) => {
    const entries: Array<{
      id: string;
      title: string;
      body: string;
      type: 'INFO' | 'WARNING' | 'CRITICAL';
      readAt: Date | null;
      createdAt: Date;
    }> = [
      {
        id: NOTIFICATION_SEED_IDS.WARNING_UNREAD_ID,
        title: 'System Load High',
        body: 'Database CPU utilization at 90%',
        type: 'WARNING',
        readAt: null,
        createdAt: new Date('2026-09-15T08:00:00.000Z'),
      },
      {
        id: NOTIFICATION_SEED_IDS.INFO_READ_ID,
        title: 'New Tenant Signup',
        body: 'Fit Life Studio has joined.',
        type: 'INFO',
        readAt: new Date('2026-09-14T15:00:00.000Z'),
        createdAt: new Date('2026-09-14T14:30:00.000Z'),
      },
      {
        id: NOTIFICATION_SEED_IDS.INFO_UNREAD_ID,
        title: 'Backup Completed',
        body: 'Nightly backup completed successfully.',
        type: 'INFO',
        readAt: null,
        createdAt: new Date('2026-09-12T06:20:00.000Z'),
      },
      {
        id: NOTIFICATION_SEED_IDS.CRITICAL_UNREAD_ID,
        title: 'Invoice Failed',
        body: 'An invoice payment failed and needs review.',
        type: 'CRITICAL',
        readAt: null,
        createdAt: new Date('2026-09-10T17:45:00.000Z'),
      },
    ];
    for (const item of entries) {
      await manager.query(
        `INSERT INTO "platform_notifications" (
           "id", "user_id", "title", "body", "type", "read_at", "created_at", "updated_at"
         ) VALUES ($1::uuid, $2::uuid, $3::varchar, $4::varchar, $5::"plat_notif_type_enum", $6::timestamptz, $7::timestamptz, $7::timestamptz)
         ON CONFLICT ("id") DO NOTHING`,
        [item.id, userId, item.title, item.body, item.type, item.readAt, item.createdAt],
      );
    }
  });
}
