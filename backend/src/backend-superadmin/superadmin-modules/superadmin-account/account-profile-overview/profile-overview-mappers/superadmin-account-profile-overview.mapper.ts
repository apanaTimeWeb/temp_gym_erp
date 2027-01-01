// RESPONSIBILITY: Pure mapper converting RawSuperadminProfileRow <-> DomainModel <-> WireData (Rule 89).
// FLOW: ReadRepo -> SuperadminAccountProfileOverviewMapper -> exact SuperadminAccountProfileDataSchema parity.

import type { SuperadminAccountProfileDomainModel } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-domain/superadmin-account-profile-overview.domain';
import type {
  RawSuperadminProfileRow,
  SuperadminAccountProfileWireData,
} from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-types/superadmin-account-profile-overview.types';

/** Pure mapper omitting null optional fields so strict frontend Zod `.optional()` never receives `null`. */
export class SuperadminAccountProfileOverviewMapper {
  /** Translates a MASTER_DB join row into a framework-free domain model. */
  static toDomain(row: RawSuperadminProfileRow): SuperadminAccountProfileDomainModel {
    const createdAt = row.created_at instanceof Date ? row.created_at : new Date(row.created_at);
    const lastLoginAt = row.last_login_at
      ? row.last_login_at instanceof Date
        ? row.last_login_at
        : new Date(row.last_login_at)
      : createdAt;

    return {
      id: row.id,
      name: row.full_name,
      email: row.email,
      phone: row.phone,
      timezone: row.timezone ?? 'Asia/Kolkata',
      language: row.language ?? 'en',
      role: 'SUPERADMIN',
      avatarUrl: row.avatar_url,
      twoFactorEnabled: Boolean(row.mfa_enabled),
      lastLoginAt,
      createdAt,
    };
  }

  /** Serializes a domain model into the canonical SuperadminAccountProfileDataSchema shape. */
  static toWire(model: SuperadminAccountProfileDomainModel): SuperadminAccountProfileWireData {
    return {
      id: model.id,
      name: model.name,
      email: model.email,
      ...(model.phone ? { phone: model.phone } : {}),
      timezone: model.timezone,
      language: model.language,
      role: model.role,
      ...(model.avatarUrl ? { avatarUrl: model.avatarUrl } : {}),
      lastLoginAt: model.lastLoginAt.toISOString(),
      createdAt: model.createdAt.toISOString(),
      twoFactorEnabled: model.twoFactorEnabled,
    };
  }
}
