// RESPONSIBILITY: Repeat-safe test/disposable-PG seed helper for TENANT_DB.announcements (Rule 100).
// FLOW: Disposable PG verifier -> seedAnnouncementFixture().

import {
  AnnouncementAudience,
  AnnouncementPriority,
  AnnouncementStatus,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-repositories/announcement.entity';

import type { EntityManager } from 'typeorm';

export interface SeedAnnouncementInput {
  readonly id: string;
  readonly gymId: string;
  readonly branchId?: string | null;
  readonly title: string;
  readonly body: string;
  readonly priority?: AnnouncementPriority;
  readonly status?: AnnouncementStatus;
  readonly audience?: readonly AnnouncementAudience[];
  readonly targetBranchIds?: readonly string[];
  readonly publishedAt?: string | null;
  readonly expiresAt?: string | null;
  readonly isPinned?: boolean;
  readonly viewCount?: number;
  readonly createdByUserId?: string | null;
  readonly createdByName?: string | null;
}

/** Inserts or keeps existing announcement row idempotently by primary key `id`. */
export async function seedAnnouncementFixture(manager: EntityManager, input: SeedAnnouncementInput): Promise<string> {
  await manager.query(
    `INSERT INTO "announcements" (
       "id","gym_id","branch_id","title","body","priority","status","audience","target_branch_ids",
       "published_at","expires_at","is_pinned","view_count","created_by_user_id","created_by_name"
     ) VALUES (
       $1::uuid,$2::uuid,$3::uuid,$4,$5,$6,$7,$8::text[],$9::uuid[],
       $10::timestamptz,$11::timestamptz,$12::boolean,$13::int,$14::uuid,$15
     ) ON CONFLICT ("id") DO NOTHING`,
    [
      input.id,
      input.gymId,
      input.branchId ?? null,
      input.title,
      input.body,
      input.priority ?? AnnouncementPriority.MEDIUM,
      input.status ?? AnnouncementStatus.ACTIVE,
      input.audience ?? [AnnouncementAudience.ALL],
      input.targetBranchIds ?? [],
      input.publishedAt ?? '2026-12-20T09:00:00Z',
      input.expiresAt ?? '2026-12-30T23:59:00Z',
      input.isPinned ?? false,
      input.viewCount ?? 0,
      input.createdByUserId ?? null,
      input.createdByName ?? 'ADMIN',
    ],
  );
  return input.id;
}
