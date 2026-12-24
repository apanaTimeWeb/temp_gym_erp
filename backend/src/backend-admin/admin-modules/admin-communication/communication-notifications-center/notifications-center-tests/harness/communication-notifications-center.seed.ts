// RESPONSIBILITY: Repeat-safe test/disposable-PG seed helper for TENANT_DB.notifications (Rule 100, 111).
// FLOW: Disposable PG verifier -> seedNotificationFixture().

import { NotificationSeverity } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-repositories/notification.entity';

import type { EntityManager } from 'typeorm';

export interface SeedNotificationInput {
  readonly id: string;
  readonly gymId: string;
  readonly branchId?: string | null;
  readonly recipientUserId: string;
  readonly title: string;
  readonly body: string;
  readonly severity?: NotificationSeverity;
  readonly readAt?: string | null;
}

/** Inserts or keeps existing notification row idempotently by primary key `id`. */
export async function seedNotificationFixture(manager: EntityManager, input: SeedNotificationInput): Promise<string> {
  await manager.query(
    `INSERT INTO "notifications" (
       "id","gym_id","branch_id","recipient_user_id","title","body","severity","read_at"
     ) VALUES ($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5,$6,$7,$8::timestamptz)
     ON CONFLICT ("id") DO NOTHING`,
    [
      input.id,
      input.gymId,
      input.branchId ?? null,
      input.recipientUserId,
      input.title,
      input.body,
      input.severity ?? NotificationSeverity.INFO,
      input.readAt ?? null,
    ],
  );
  return input.id;
}
