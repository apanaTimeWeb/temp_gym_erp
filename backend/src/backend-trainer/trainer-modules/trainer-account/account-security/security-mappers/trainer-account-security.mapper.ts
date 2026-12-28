// RESPONSIBILITY: Maps raw MASTER_DB posture rows to pure domain model and safe response DTO (Rules 35, 70, 89).
// FLOW: ReadRepository -> RawTrainerSecurityPostureRow -> toDomain() -> toPostureResponse().

import { TrainerSecurityPostureDomain } from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-domain/trainer-account-security.domain';

import type {
  RawTrainerSecurityPostureRow,
  TrainerSecurityPostureWireData,
} from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-types/trainer-account-security.types';

/** Converts a typed SQL timestamp value into canonical ISO-8601 UTC string (Rule 71). */
function toIsoUtc(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

/** Parses PostgreSQL bigint/int count values safely into finite non-negative integer. */
function toSafeCount(value: number | string): number {
  const parsed = typeof value === 'number' ? value : Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

/** Pure mapper isolating SQL row shapes from domain and HTTP response layers. */
export const TrainerAccountSecurityMapper = {
  /** Maps raw MASTER_DB row into pure TrainerSecurityPostureDomain object. */
  toDomain(row: RawTrainerSecurityPostureRow): TrainerSecurityPostureDomain {
    return new TrainerSecurityPostureDomain(
      row.id,
      row.email,
      Boolean(row.mfa_enabled),
      Boolean(row.is_active),
      toSafeCount(row.active_session_count),
      toIsoUtc(row.updated_at),
    );
  },

  /** Serializes domain security posture into safe wire DTO (never includes hashes or secrets). */
  toPostureResponse(domain: TrainerSecurityPostureDomain): TrainerSecurityPostureWireData {
    return {
      id: domain.id,
      email: domain.email,
      mfaEnabled: domain.mfaEnabled,
      accountActive: domain.accountActive,
      activeSessionCount: domain.activeSessionCount,
      passwordLastUpdatedAt: domain.passwordLastUpdatedAt,
    };
  },
};
