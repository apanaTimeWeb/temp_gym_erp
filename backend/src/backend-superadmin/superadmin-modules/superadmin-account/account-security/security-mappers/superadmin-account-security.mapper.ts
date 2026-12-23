// RESPONSIBILITY: Pure mapper converting RawSuperadminSecurityProfileRow <-> DomainModel <-> WireData (Rules 35, 89).
// FLOW: ReadRepo -> SuperadminAccountSecurityMapper -> exact SuperadminAccountProfileDataSchema parity.

import type { SuperadminAccountSecurityDomainModel } from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-domain/superadmin-account-security.domain';
import type {
  RawSuperadminSecurityProfileRow,
  SuperadminSecurityProfileWireData,
} from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-types/superadmin-account-security.types';

/** Pure mapper omitting null optional fields and never exposing password hashes or MFA secrets. */
export class SuperadminAccountSecurityMapper {
  /** Converts DB join projection into framework-free domain model. */
  static toDomain(row: RawSuperadminSecurityProfileRow): SuperadminAccountSecurityDomainModel {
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

  /** Serializes domain model to match frontend SuperadminAccountProfileDataSchema 1:1. */
  static toWire(model: SuperadminAccountSecurityDomainModel): SuperadminSecurityProfileWireData {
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
