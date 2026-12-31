// RESPONSIBILITY: Validates PATCH update, status mutation, and Rule 39 provisioning transition DTOs (Rules 15, 39, 116).
// FLOW: HTTP body -> GlobalValidationPipe -> gyms-directory command controller & orchestrator.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

import { TenantDbLifecycleStatus } from '@/core/constants/auth.roles.constants';

import {
  GymAccessStatus,
  GymSubscriptionState,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-constants/superadmin-gyms-directory.constants';

/** Partial update DTO aligned with frontend UpdateTenantInput. */
export class SuperadminGymUpdateDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  gymName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  ownerName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Matches(/^[0-9+\- ]{7,20}$/)
  phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(60)
  planId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(2147483647)
  memberCount?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  city?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  state?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(300)
  address?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(20)
  postalCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(32)
  gstNumber?: string;
}

/** Status mutation DTO accepting combined FE status OR explicit accessStatus/subscriptionState axes. */
export class SuperadminGymStatusDto {
  @ApiPropertyOptional({ enum: ['ACTIVE', 'SUSPENDED', 'TRIAL', 'EXPIRED', 'CANCELLED'] })
  @IsOptional()
  @IsIn(['ACTIVE', 'SUSPENDED', 'TRIAL', 'EXPIRED', 'CANCELLED'])
  status?: 'ACTIVE' | 'SUSPENDED' | 'TRIAL' | 'EXPIRED' | 'CANCELLED';

  @ApiPropertyOptional({ enum: GymAccessStatus })
  @IsOptional()
  @IsEnum(GymAccessStatus)
  accessStatus?: GymAccessStatus;

  @ApiPropertyOptional({ enum: GymSubscriptionState })
  @IsOptional()
  @IsEnum(GymSubscriptionState)
  subscriptionState?: GymSubscriptionState;

  @ApiPropertyOptional({ maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  reason?: string;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

/** Explicit Rule 39 tenant database provisioning state transition DTO. */
export class SuperadminGymProvisionDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  gymId!: string;

  @ApiProperty({ enum: TenantDbLifecycleStatus })
  @IsEnum(TenantDbLifecycleStatus)
  targetStatus!: TenantDbLifecycleStatus;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
