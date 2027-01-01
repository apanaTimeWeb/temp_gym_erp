// RESPONSIBILITY: Translates between DB rows/entities, pure domain model, and masked response DTO (Rules 35, 53, 82A, 89).
// FLOW: ReadRepository -> TrainerAccountPersonalProfileMapper.toDomain() -> Service -> toResponseDto() -> ResponseInterceptor.

import { UserRole } from '@/core/constants/auth.roles.constants';

import { TRAINER_PERSONAL_PROFILE_DEFAULTS } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-constants/trainer-account-personal-profile.constants';
import { TrainerAccountPersonalProfileDomainModel } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-domain/trainer-account-personal-profile.domain';
import {
  maskBankAccountNumber,
  maskUpiId,
  toSafePhotoUrl,
} from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-mappers/trainer-account-personal-profile-payout-mask.mapper';
import { TrainerProfileEntity } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-repositories/trainer-profile.entity';

import type { TrainerProfileExtensionDomainInput } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-domain/trainer-account-personal-profile.domain';
import type { TrainerAccountPersonalProfileResponseDto } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-dto/trainer-account-personal-profile-response.dto';
import type { TrainerProfileJoinedRow } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-types/trainer-account-personal-profile.types';

function toStringArray(raw: unknown): string[] {
  return Array.isArray(raw) ? raw.filter((item): item is string => typeof item === 'string') : [];
}

function toJoinedAtString(joinedDate: string | Date | null, createdAt: Date): string {
  if (typeof joinedDate === 'string' && joinedDate.trim().length > 0) return joinedDate.slice(0, 10);
  if (joinedDate instanceof Date && !Number.isNaN(joinedDate.getTime())) {
    return joinedDate.toISOString().slice(0, 10);
  }
  return createdAt instanceof Date && !Number.isNaN(createdAt.getTime())
    ? createdAt.toISOString().slice(0, 10)
    : new Date(0).toISOString().slice(0, 10);
}

function buildAvatarInitial(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() ?? '').join('') || TRAINER_PERSONAL_PROFILE_DEFAULTS.DEFAULT_AVATAR_INITIAL;
}

/** Pure bidirectional mapper isolating ORM entities from domain/DTO layers (Rule 89). */
export class TrainerAccountPersonalProfileMapper {
  /** Maps joined TENANT_DB row + optional decrypted payout values into a pure domain model. */
  static toDomain(
    row: TrainerProfileJoinedRow,
    decrypted: { accountNumber: string | null; upiId: string | null },
  ): TrainerAccountPersonalProfileDomainModel {
    const emergency =
      row.emergency_contact_name && row.emergency_contact_phone
        ? { name: row.emergency_contact_name, phone: row.emergency_contact_phone, relation: row.emergency_contact_relation ?? '' }
        : null;
    return new TrainerAccountPersonalProfileDomainModel(
      row.staff_id, row.user_id, row.gym_id, row.branch_id ?? row.primary_branch_id,
      row.full_name, row.email, row.phone, UserRole.TRAINER,
      toStringArray(row.specialization), toJoinedAtString(row.joined_date, row.created_at),
      buildAvatarInitial(row.full_name), toStringArray(row.certifications),
      row.bio, row.experience_years, toSafePhotoUrl(row.profile_photo_url),
      toStringArray(row.languages_spoken), emergency, row.bank_name,
      maskBankAccountNumber(decrypted.accountNumber), row.ifsc_code,
      row.account_holder_name, maskUpiId(decrypted.upiId),
    );
  }

  /** Maps pure domain extension input to a TrainerProfileEntity inside the repository boundary. */
  static toEntity(input: TrainerProfileExtensionDomainInput): TrainerProfileEntity {
    const entity = new TrainerProfileEntity();
    Object.assign(entity, input);
    return entity;
  }

  /** Maps domain model to frontend-aligned response DTO omitting internal gymId/branchId and raw PII. */
  static toResponseDto(domain: TrainerAccountPersonalProfileDomainModel): TrainerAccountPersonalProfileResponseDto {
    const bankDetails = {
      ...(domain.bankName ? { bankName: domain.bankName } : {}),
      ...(domain.accountNumberMasked ? { accountNumber: domain.accountNumberMasked } : {}),
      ...(domain.ifscCode ? { ifscCode: domain.ifscCode } : {}),
      ...(domain.accountHolderName ? { accountHolderName: domain.accountHolderName } : {}),
      ...(domain.upiIdMasked ? { upiId: domain.upiIdMasked } : {}),
    };
    const hasBank = Object.keys(bankDetails).length > 0;
    return {
      id: domain.staffId, name: domain.name, email: domain.email, phone: domain.phone,
      role: domain.role, specialization: domain.specialization,
      joinedAt: domain.joinedAt, avatarInitial: domain.avatarInitial,
      ...(domain.certifications.length > 0 ? { certifications: domain.certifications } : {}),
      ...(domain.specialization.length > 0 ? { specialties: domain.specialization } : {}),
      ...(domain.emergencyContact ? { emergencyContact: domain.emergencyContact } : {}),
      ...(domain.bio !== null ? { bio: domain.bio } : {}),
      ...(domain.experienceYears !== null ? { experienceYears: domain.experienceYears } : {}),
      ...(domain.profilePhotoUrl ? { profilePhotoUrl: domain.profilePhotoUrl } : {}),
      ...(domain.languagesSpoken.length > 0 ? { languagesSpoken: domain.languagesSpoken } : {}),
      ...(hasBank ? { bankDetails } : {}),
      ...bankDetails,
    };
  }
}
