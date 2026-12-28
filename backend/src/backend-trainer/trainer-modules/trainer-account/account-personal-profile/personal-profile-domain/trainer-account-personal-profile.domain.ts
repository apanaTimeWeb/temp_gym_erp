// RESPONSIBILITY: Defines framework-free pure domain model for trainer personal profile (Rule 89 — zero ORM imports).
// FLOW: Mapper.toDomain() -> TrainerAccountPersonalProfileDomainModel -> Services -> Mapper.toResponseDto().

import type { TrainerProfileEmergencyContact } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-types/trainer-account-personal-profile.types';

/** Pure domain snapshot for creating/updating TENANT_DB.trainer_profiles extension rows. */
export interface TrainerProfileExtensionDomainInput {
  readonly gymId: string;
  readonly branchId: string | null;
  readonly staffId: string;
  readonly specialization: string[];
  readonly bio: string | null;
  readonly experienceYears: number | null;
  readonly profilePhotoUrl: string | null;
  readonly languagesSpoken: string[];
  readonly accountHolderName: string | null;
  readonly emergencyContactRelation: string | null;
}

/** Pure domain model representing a trainer's combined staff + personal profile state (Rule 89). */
export class TrainerAccountPersonalProfileDomainModel {
  constructor(
    public readonly staffId: string,
    public readonly userId: string | null,
    public readonly gymId: string,
    public readonly branchId: string | null,
    public readonly name: string,
    public readonly email: string,
    public readonly phone: string,
    public readonly role: string,
    public readonly specialization: string[],
    public readonly joinedAt: string,
    public readonly avatarInitial: string,
    public readonly certifications: string[],
    public readonly bio: string | null,
    public readonly experienceYears: number | null,
    public readonly profilePhotoUrl: string | null,
    public readonly languagesSpoken: string[],
    public readonly emergencyContact: TrainerProfileEmergencyContact | null,
    public readonly bankName: string | null,
    public readonly accountNumberMasked: string | null,
    public readonly ifscCode: string | null,
    public readonly accountHolderName: string | null,
    public readonly upiIdMasked: string | null,
  ) {}

  /** Computes whether payout details satisfy frontend readiness rules (UPI or full bank triplet). */
  hasPayoutConfigured(): boolean {
    if (this.upiIdMasked && this.upiIdMasked.trim().length > 0) {
      return true;
    }
    return Boolean(this.bankName && this.accountNumberMasked && this.ifscCode);
  }
}
