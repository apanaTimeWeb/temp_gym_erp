// RESPONSIBILITY: Defines isolated TypeScript interfaces and row shapes for trainer personal profile (Rule 4).
// FLOW: Repositories, Mappers, Services, Controllers -> typed domain & wire contracts (zero ORM imports).

import type { ApiSuccess } from '@/core/types/api-response.types';

/** Scoped actor metadata extracted strictly from verified JWT context (Rule 0G). */
export interface TrainerProfileScopeContext {
  readonly userId: string;
  readonly gymId: string;
  readonly branchId: string | null;
  readonly correlationId: string;
  readonly ipAddress: string | null;
}

/** Emergency contact object matching frontend TrainerProfileDataSchema. */
export interface TrainerProfileEmergencyContact {
  readonly name: string;
  readonly phone: string;
  readonly relation: string;
}

/** Nested banking and UPI payout details matching frontend TrainerProfileDataSchema. */
export interface TrainerProfileBankDetails {
  readonly bankName?: string;
  readonly accountNumber?: string;
  readonly ifscCode?: string;
  readonly accountHolderName?: string;
  readonly upiId?: string;
}

/** Raw SQL projection returned from TENANT_DB.staff LEFT JOIN TENANT_DB.trainer_profiles. */
export interface TrainerProfileJoinedRow {
  readonly staff_id: string;
  readonly user_id: string | null;
  readonly gym_id: string;
  readonly branch_id: string | null;
  readonly primary_branch_id: string;
  readonly full_name: string;
  readonly email: string;
  readonly phone: string;
  readonly role_code: string;
  readonly joined_date: string | Date | null;
  readonly created_at: Date;
  readonly certifications: unknown;
  readonly bank_name: string | null;
  readonly bank_account_encrypted: string | null;
  readonly ifsc_code: string | null;
  readonly upi_id_encrypted: string | null;
  readonly emergency_contact_name: string | null;
  readonly emergency_contact_phone: string | null;
  readonly tp_id: string | null;
  readonly specialization: unknown;
  readonly bio: string | null;
  readonly experience_years: number | null;
  readonly profile_photo_url: string | null;
  readonly languages_spoken: unknown;
  readonly account_holder_name: string | null;
  readonly emergency_contact_relation: string | null;
}

/** Application-layer normalized update payload passed from Orchestrator to WriteRepository (Rule 99). */
export interface TrainerProfilePersistenceUpdate {
  readonly scope: TrainerProfileScopeContext;
  readonly fullName: string;
  readonly phone: string;
  readonly specialization: readonly string[];
  readonly bio: string | null;
  readonly experienceYears: number | null;
  readonly bankName: string | null;
  readonly ifscCode: string | null;
  readonly bankAccountEncrypted: string | null;
  readonly upiIdEncrypted: string | null;
  readonly accountHolderName: string | null;
  readonly fieldsChanged: readonly string[];
  readonly bankAccountUpdated: boolean;
  readonly upiIdUpdated: boolean;
}

/** Serialized response data shape matching frontend TrainerProfileDataSchema 1:1 (Rule 82A). */
export interface TrainerProfileWireData {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly phone: string;
  readonly role: string;
  readonly specialization: string[];
  readonly joinedAt: string;
  readonly avatarInitial: string;
  readonly certifications?: string[];
  readonly specialties?: string[];
  readonly emergencyContact?: TrainerProfileEmergencyContact;
  readonly bio?: string;
  readonly experienceYears?: number;
  readonly profilePhotoUrl?: string;
  readonly languagesSpoken?: string[];
  readonly bankDetails?: TrainerProfileBankDetails;
  readonly bankName?: string;
  readonly accountNumber?: string;
  readonly ifscCode?: string;
  readonly accountHolderName?: string;
  readonly upiId?: string;
}

/** Canonical command envelope returned by IdempotencyService and PATCH controller (Rule 28 & Rule 103). */
export type TrainerProfileCommandEnvelope<T> = ApiSuccess<T> & Record<string, unknown>;

/** Fallback identity row verified read-only from MASTER_DB.users (Rule 39A). */
export interface TrainerMasterIdentityRow {
  readonly id: string;
  readonly email: string;
  readonly full_name: string;
  readonly phone: string | null;
}
