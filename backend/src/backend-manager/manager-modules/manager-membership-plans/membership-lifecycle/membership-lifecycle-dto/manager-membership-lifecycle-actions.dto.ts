// RESPONSIBILITY: Validates membership lifecycle action DTOs (activate, renew, freeze, change-request) (Rules 37, 46, 71).
// FLOW: POST /api/v1/manager/plans/{membership-activate,membership-renew,membership-freeze,change-requests} -> ValidationPipe.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUUID, Matches, MaxLength, MinLength } from 'class-validator';

import {
  MEMBERSHIP_LIMITS,
  MEMBERSHIP_PATTERNS,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-constants/manager-membership-lifecycle.constants';

const sanitizeText = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.replace(/<[^>]*>/g, '').trim() : value;

const normalizeCoupon = ({ value }: { value: unknown }): unknown => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim().toUpperCase();
  return trimmed.length > 0 ? trimmed : undefined;
};

/** Request payload for POST /api/v1/manager/plans/membership-activate. */
export class ActivateMembershipDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  memberId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  planId!: string;

  @ApiProperty({ example: '2026-12-26' })
  @Matches(MEMBERSHIP_PATTERNS.ISO_DATE)
  startDate!: string;

  @ApiPropertyOptional({ maxLength: 40, example: 'SAVE10' })
  @IsOptional()
  @Transform(normalizeCoupon)
  @IsString()
  @MaxLength(40)
  couponCode?: string;
}

/** Request payload for POST /api/v1/manager/plans/membership-renew. */
export class RenewMembershipDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  memberId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  planId!: string;

  @ApiProperty({ example: '2027-01-26' })
  @Matches(MEMBERSHIP_PATTERNS.ISO_DATE)
  newExpiryDate!: string;

  @ApiPropertyOptional({ maxLength: 40, example: 'RENEW10' })
  @IsOptional()
  @Transform(normalizeCoupon)
  @IsString()
  @MaxLength(40)
  couponCode?: string;
}

/** Request payload for POST /api/v1/manager/plans/membership-freeze. */
export class FreezeMembershipDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  memberId!: string;

  @ApiProperty({ example: '2026-12-27' })
  @Matches(MEMBERSHIP_PATTERNS.ISO_DATE)
  freezeFrom!: string;

  @ApiProperty({ example: '2027-01-10' })
  @Matches(MEMBERSHIP_PATTERNS.ISO_DATE)
  freezeUntil!: string;
}

/** Request payload for POST /api/v1/manager/plans/change-requests. */
export class CreateMembershipChangeRequestDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  planId!: string;

  @ApiProperty({ example: 'Requesting seasonal corporate pricing tier.' })
  @Transform(sanitizeText)
  @IsString()
  @MinLength(1)
  @MaxLength(MEMBERSHIP_LIMITS.MAX_NOTE_LENGTH)
  note!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  subscriptionId?: string;
}

/** Validated decision payload for PATCH /api/v1/manager/plans/change-requests/:id. */
export class DecideChangeRequestDto {
  @ApiProperty({ enum: ['APPROVED', 'REJECTED'] })
  @IsString()
  @IsIn(['APPROVED', 'REJECTED'])
  status!: 'APPROVED' | 'REJECTED';
}

/** Request payload for POST /api/v1/manager/plans/membership-unfreeze. */
export class UnfreezeMembershipDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  memberId!: string;

  @ApiPropertyOptional({ example: '2027-01-05', description: 'Optional civil date (YYYY-MM-DD); defaults to tenant today.' })
  @IsOptional()
  @Matches(MEMBERSHIP_PATTERNS.ISO_DATE)
  unfreezeDate?: string;
}

/** Request payload for POST /api/v1/manager/plans/membership-cancel. */
export class CancelMembershipDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  memberId!: string;

  @ApiProperty({ example: 'Member relocated to another city.' })
  @Transform(sanitizeText)
  @IsString()
  @MinLength(3)
  @MaxLength(MEMBERSHIP_LIMITS.MAX_NOTE_LENGTH)
  reason!: string;
}

/** Request payload for POST /api/v1/manager/plans/membership-branch-transfer. */
export class TransferMembershipBranchDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  memberId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  targetBranchId!: string;

  @ApiPropertyOptional({ example: 'Member shifted residence near West Branch.' })
  @IsOptional()
  @Transform(sanitizeText)
  @IsString()
  @MaxLength(MEMBERSHIP_LIMITS.MAX_NOTE_LENGTH)
  reason?: string;
}
