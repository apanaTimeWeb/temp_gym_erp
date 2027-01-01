// RESPONSIBILITY: Offline domain fixture + idempotent disposable PG 19 seed for release-notes (Rule 0G-B & Gate 8).
// FLOW: Unit tests -> buildReleaseNoteSeed(); PG harness -> seedReleaseNotesPg(dataSource).

import { ReleaseNoteDomainModel } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-domain/superadmin-release-notes.domain';

import type { DataSource } from 'typeorm';

/** Fixed deterministic UUIDs owned solely by the release-notes disposable harness seed. */
export const RELEASE_NOTES_SEED_IDS = Object.freeze({
  NOTE_PUBLISHED_ID: '99000000-0000-4000-8000-000000002301',
  NOTE_DRAFT_ID: '99000000-0000-4000-8000-000000002302',
  FLAG_ID: '99000000-0000-4000-8000-000000002311',
} as const);

/** Deterministic domain fixture for offline unit tests. */
export function buildReleaseNoteSeed(
  overrides?: Partial<{
    id: string;
    version: string;
    title: string;
    content: string;
    publishedAt: Date | null;
  }>,
): ReleaseNoteDomainModel {
  const now = new Date('2026-12-23T12:00:00.000Z');
  return new ReleaseNoteDomainModel(
    overrides?.id ?? RELEASE_NOTES_SEED_IDS.NOTE_PUBLISHED_ID,
    overrides?.version ?? 'v2.6.0',
    overrides?.title ?? 'Release Notes Launch',
    overrides?.content ?? 'Dedicated release notes workspace shipped.',
    overrides?.publishedAt === undefined ? now : overrides.publishedAt,
    now,
    now,
  );
}

/** Seeds idempotent published + draft release notes and 1 read-only feature flag for PG 19 proof. */
export async function seedReleaseNotesPg(dataSource: DataSource): Promise<void> {
  await dataSource.transaction(async (manager) => {
    await manager.query(
      `INSERT INTO "platform_release_notes" ("id", "version", "title", "body", "published_at")
       VALUES
         ($1::uuid, 'v2.6.0', 'Analytics Launch', 'New health report views.', '2026-12-20T10:00:00Z'::timestamptz),
         ($2::uuid, 'v2.7.0-rc1', 'Draft Preview', 'Upcoming webhooks table.', NULL)
       ON CONFLICT ("id") DO NOTHING`,
      [RELEASE_NOTES_SEED_IDS.NOTE_PUBLISHED_ID, RELEASE_NOTES_SEED_IDS.NOTE_DRAFT_ID],
    );
    await manager.query(
      `INSERT INTO "platform_feature_flags" ("id", "flag_key", "gym_id", "is_enabled", "description", "config_json")
       VALUES ($1::uuid, 'release_notes_banner', NULL, true, 'Shows changelog pill', '{"name":"Changelog Banner"}'::jsonb)
       ON CONFLICT ("id") DO NOTHING`,
      [RELEASE_NOTES_SEED_IDS.FLAG_ID],
    );
  });
}
