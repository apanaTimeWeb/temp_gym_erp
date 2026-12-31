// RESPONSIBILITY: Validates POST /api/v1/manager/members and PATCH /api/v1/manager/members/:id payloads (Rules 37, 46, 53, 109).
// FLOW: HTTP JSON body -> GlobalValidationPipe -> CommandController -> Orchestrator.

import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsEmail, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';

import {
  MANAGER_BILLING_CYCLES,
  MANAGER_MEMBERS_LIMITS,
  MANAGER_MEMBER_FE_STATUSES,
  type ManagerBillingCycle,
  type ManagerMemberFeStatus,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-constants/manager-members-directory.constants';

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const trimStr = ({ value }: { value: unknown }): unknown => (typeof value === 'string' ? value.trim() : value);
const emptyToUndef = ({ value }: { value: unknown }): unknown => (typeof value === 'string' && value.trim() === '' ? undefined : typeof value === 'string' ? value.trim() : value);

const normalizeMemberBillingCycle = ({ value }: { value: unknown }): unknown => {
  if (typeof value !== 'string') return value;
  const up = value.trim().toUpperCase();
  const aliases: Record<string, string> = {
    ONE_MONTH: 'MONTHLY',
    THREE_MONTHS: 'QUARTERLY',
    SIX_MONTHS: 'HALF_YEARLY',
    TWELVE_MONTHS: 'YEARLY',
  };
  return aliases[up] ?? up;
};

/** Create member payload enforcing integer minor-unit money, Aadhaar format, and DB length bounds. */
export class CreateManagerMemberDto {
  @ApiProperty({ minLength: 2, maxLength: MANAGER_MEMBERS_LIMITS.NAME_MAX })
  @Transform(trimStr)
  @IsString()
  @MinLength(MANAGER_MEMBERS_LIMITS.NAME_MIN)
  @MaxLength(MANAGER_MEMBERS_LIMITS.NAME_MAX)
  name!: string;

  @ApiPropertyOptional({ maxLength: MANAGER_MEMBERS_LIMITS.EMAIL_MAX })
  @Transform(emptyToUndef)
  @IsOptional()
  @IsEmail()
  @MaxLength(MANAGER_MEMBERS_LIMITS.EMAIL_MAX)
  email?: string;

  @ApiProperty({ example: '+919876543210' })
  @Transform(trimStr)
  @IsString()
  @MinLength(MANAGER_MEMBERS_LIMITS.PHONE_MIN)
  @MaxLength(MANAGER_MEMBERS_LIMITS.PHONE_MAX)
  phone!: string;

  @ApiPropertyOptional({ enum: ['MALE', 'FEMALE', 'OTHER'] })
  @IsOptional()
  @IsIn(['MALE', 'FEMALE', 'OTHER'])
  gender?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_MEMBERS_LIMITS.ADDRESS_MAX })
  @Transform(emptyToUndef)
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_MEMBERS_LIMITS.ADDRESS_MAX)
  address?: string;

  @ApiPropertyOptional({ description: '12-digit Aadhaar (encrypted at rest via AES-256-GCM)' })
  @Transform(emptyToUndef)
  @IsOptional()
  @Matches(/^\d{12}$/)
  aadhaar?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_MEMBERS_LIMITS.MEDICAL_MAX })
  @Transform(emptyToUndef)
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_MEMBERS_LIMITS.MEDICAL_MAX)
  medicalHistory?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @Transform(emptyToUndef)
  @IsOptional()
  @IsUUID()
  planId?: string;

  @ApiPropertyOptional({ enum: MANAGER_BILLING_CYCLES })
  @Transform(normalizeMemberBillingCycle)
  @IsOptional()
  @IsIn(MANAGER_BILLING_CYCLES)
  billingCycle?: ManagerBillingCycle;

  @ApiPropertyOptional({ minimum: 0, maximum: MANAGER_MEMBERS_LIMITS.MAX_CUSTOM_DAYS })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MANAGER_MEMBERS_LIMITS.MAX_CUSTOM_DAYS)
  customDays?: number;

  @ApiPropertyOptional({ description: 'Initial paid amount in integer minor units', minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MANAGER_MEMBERS_LIMITS.MAX_AMOUNT_MINOR)
  paidAmount?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(40)
  paymentMethod?: string;

  @ApiPropertyOptional({ example: '2026-12-26' })
  @Transform(emptyToUndef)
  @IsOptional()
  @Matches(DATE_ONLY_REGEX)
  joinDate?: string;

  @ApiPropertyOptional({ example: '2026-12-26' })
  @Transform(emptyToUndef)
  @IsOptional()
  @Matches(DATE_ONLY_REGEX)
  dateOfBirth?: string;

  @ApiPropertyOptional({ enum: MANAGER_MEMBER_FE_STATUSES })
  @IsOptional()
  @IsIn(MANAGER_MEMBER_FE_STATUSES)
  status?: ManagerMemberFeStatus;

  @ApiPropertyOptional({ example: '2027-01-25' })
  @Transform(emptyToUndef)
  @IsOptional()
  @Matches(DATE_ONLY_REGEX)
  freezeUntil?: string;
}

/** Partial update DTO inheriting CreateManagerMemberDto rules. */
export class UpdateManagerMemberDto extends PartialType(CreateManagerMemberDto) {}
