// RESPONSIBILITY: Validates and sanitizes PATCH /api/v1/trainer/profile request payloads matching frontend Zod schema 1:1 (Rules 3, 37, 46, 67).
// FLOW: HTTP PATCH body -> GlobalValidationPipe (whitelist+forbidNonWhitelisted) -> UpdateTrainerAccountPersonalProfileDto -> Orchestrator.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import {
  TRAINER_PERSONAL_PROFILE_LIMITS,
  TRAINER_PERSONAL_PROFILE_PATTERNS,
} from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-constants/trainer-account-personal-profile.constants';

const trimPlainText = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? sanitizePlainText(value) : value;

const trimStringArray = ({ value }: { value: unknown }): unknown =>
  Array.isArray(value)
    ? value.map((item) => (typeof item === 'string' ? sanitizePlainText(item) : item))
    : value;

/**
 * Request DTO for trainer personal profile updates.
 * Strictly forbids managed/privileged fields (email, role, id, gymId, branchId, password).
 * Supports both partial and full updates matching frontend form and MSW contracts.
 */
export class UpdateTrainerAccountPersonalProfileDto {
  /** Trainer display name (1..120 chars). */
  @ApiPropertyOptional({ maxLength: TRAINER_PERSONAL_PROFILE_LIMITS.NAME_MAX, example: 'Michael Trainer' })
  @IsOptional()
  @Transform(trimPlainText)
  @IsString()
  @MinLength(TRAINER_PERSONAL_PROFILE_LIMITS.NAME_MIN)
  @MaxLength(TRAINER_PERSONAL_PROFILE_LIMITS.NAME_MAX)
  name?: string;

  /** Contact phone number (empty string allowed when clearing; formatted digits/+/-/spaces max 30 chars). */
  @ApiPropertyOptional({ maxLength: TRAINER_PERSONAL_PROFILE_LIMITS.PHONE_MAX_INPUT, example: '+91 98765 43210' })
  @IsOptional()
  @Transform(trimPlainText)
  @IsString()
  @MaxLength(TRAINER_PERSONAL_PROFILE_LIMITS.PHONE_MAX_INPUT)
  @Matches(/^(?:$|\+?[\d\s-]+)$/, { message: 'phone must contain digits, spaces, hyphens, or a leading +' })
  phone?: string;

  /** Selected coaching specializations (max 10 items). */
  @ApiPropertyOptional({ type: [String], maxItems: TRAINER_PERSONAL_PROFILE_LIMITS.SPECIALIZATION_MAX_ITEMS })
  @IsOptional()
  @Transform(trimStringArray)
  @IsArray()
  @ArrayMaxSize(TRAINER_PERSONAL_PROFILE_LIMITS.SPECIALIZATION_MAX_ITEMS)
  @IsString({ each: true })
  @MaxLength(TRAINER_PERSONAL_PROFILE_LIMITS.SPECIALIZATION_ITEM_MAX, { each: true })
  specialization?: string[];

  /** Short professional coaching biography (max 500 chars). */
  @ApiPropertyOptional({ maxLength: TRAINER_PERSONAL_PROFILE_LIMITS.BIO_MAX })
  @IsOptional()
  @Transform(trimPlainText)
  @IsString()
  @MaxLength(TRAINER_PERSONAL_PROFILE_LIMITS.BIO_MAX)
  bio?: string;

  /** Years of coaching experience (0..50). */
  @ApiPropertyOptional({ minimum: TRAINER_PERSONAL_PROFILE_LIMITS.EXPERIENCE_MIN, maximum: TRAINER_PERSONAL_PROFILE_LIMITS.EXPERIENCE_MAX })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(TRAINER_PERSONAL_PROFILE_LIMITS.EXPERIENCE_MIN)
  @Max(TRAINER_PERSONAL_PROFILE_LIMITS.EXPERIENCE_MAX)
  experienceYears?: number;

  /** Payout bank institution name (max 100 chars). */
  @ApiPropertyOptional({ maxLength: TRAINER_PERSONAL_PROFILE_LIMITS.BANK_NAME_MAX })
  @IsOptional()
  @Transform(trimPlainText)
  @IsString()
  @MaxLength(TRAINER_PERSONAL_PROFILE_LIMITS.BANK_NAME_MAX)
  bankName?: string;

  /** Payout bank account number (encrypted at rest via AES-256-GCM; masked echo preserves stored value). */
  @ApiPropertyOptional({ maxLength: TRAINER_PERSONAL_PROFILE_LIMITS.ACCOUNT_NUMBER_MAX })
  @IsOptional()
  @Transform(trimPlainText)
  @IsString()
  @MaxLength(TRAINER_PERSONAL_PROFILE_LIMITS.ACCOUNT_NUMBER_MAX)
  accountNumber?: string;

  /** Bank branch IFSC code (normalized uppercase, max 20 chars). */
  @ApiPropertyOptional({ maxLength: TRAINER_PERSONAL_PROFILE_LIMITS.IFSC_MAX })
  @IsOptional()
  @Transform(({ value }: { value: unknown }): unknown =>
    typeof value === 'string' ? sanitizePlainText(value).toUpperCase() : value,
  )
  @IsString()
  @MaxLength(TRAINER_PERSONAL_PROFILE_LIMITS.IFSC_MAX)
  @Matches(new RegExp(`^(?:$|${TRAINER_PERSONAL_PROFILE_PATTERNS.IFSC_FORMAT.source.slice(1, -1)})$`), {
    message: 'ifscCode must contain only alphanumeric characters',
  })
  ifscCode?: string;

  /** Bank account holder legal name (max 100 chars). */
  @ApiPropertyOptional({ maxLength: TRAINER_PERSONAL_PROFILE_LIMITS.ACCOUNT_HOLDER_MAX })
  @IsOptional()
  @Transform(trimPlainText)
  @IsString()
  @MaxLength(TRAINER_PERSONAL_PROFILE_LIMITS.ACCOUNT_HOLDER_MAX)
  accountHolderName?: string;

  /** Payout UPI VPA identifier (encrypted at rest via AES-256-GCM; masked echo preserves stored value). */
  @ApiPropertyOptional({ maxLength: TRAINER_PERSONAL_PROFILE_LIMITS.UPI_MAX })
  @IsOptional()
  @Transform(trimPlainText)
  @IsString()
  @MaxLength(TRAINER_PERSONAL_PROFILE_LIMITS.UPI_MAX)
  upiId?: string;
}
