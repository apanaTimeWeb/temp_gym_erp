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
