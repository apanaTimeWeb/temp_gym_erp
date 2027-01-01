// RESPONSIBILITY: Pure mappers projecting release notes and read-only flag rows to FE Zod schemas (Rules 78, 82A).
// FLOW: Repos -> SuperadminReleaseNotesMapper -> API JSON envelope.

import { ReleaseNoteDomainModel } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-domain/superadmin-release-notes.domain';

import type {
  RawFlagProjectionRow,
  RawReleaseNoteRow,
  ReleaseNotesFlagProjectionWire,
  ReleaseNoteWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-types/superadmin-release-notes.types';

/** Pure static mapper enforcing 1:1 parity with FE ReleaseNoteSchema and FeatureFlagSchema. */
export class SuperadminReleaseNotesMapper {
  /** Maps raw SQL release note row into ReleaseNoteDomainModel. */
  static toDomain(row: RawReleaseNoteRow): ReleaseNoteDomainModel {
    return new ReleaseNoteDomainModel(
      row.id,
      row.version,
      row.title,
      row.body,
      row.published_at ? new Date(row.published_at) : null,
      new Date(row.created_at),
      new Date(row.updated_at),
    );
  }

  /** Projects domain model strictly to FE ReleaseNoteSchema. */
  static toWire(domain: ReleaseNoteDomainModel): ReleaseNoteWire {
    return {
      id: domain.id,
      version: domain.version,
      title: domain.title,
      content: domain.content,
      date: domain.effectiveDate.toISOString(),
      isPublished: domain.isPublished,
    };
  }

  /** Projects read-only MASTER_DB.platform_feature_flags row strictly to FE FeatureFlagSchema. */
  static toFlagProjectionWire(row: RawFlagProjectionRow): ReleaseNotesFlagProjectionWire {
    const rawName = row.config_json?.name;
    const name =
      typeof rawName === 'string' && rawName.trim().length > 0 ? rawName.trim() : row.flag_key;
    return {
      id: row.id,
      name,
      description: row.description ?? '',
      isGlobalEnabled: Boolean(row.is_enabled),
      enabledTenantIds: Array.isArray(row.enabled_tenant_ids) ? [...row.enabled_tenant_ids] : [],
    };
  }
}
