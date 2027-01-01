// RESPONSIBILITY: Validates POST /api/v1/superadmin/gyms tenant creation payload (Rules 15, 29, 53, 116).
// FLOW: HTTP body -> GlobalValidationPipe (whitelist + forbidNonWhitelisted) -> CreateGymOrchestrator.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  IsEmail,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

const OWNER_PASSWORD_POLICY = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/;

import { GymBillingCycle } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-constants/superadmin-gyms-directory.constants';

/** Strict creation DTO aligned with frontend CreateTenantInput. */
export class SuperadminGymCreateDto {
  @ApiProperty({ example: 'Iron Temple Koramangala' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  gymName!: string;

  @ApiPropertyOptional({ example: 'iron_temple_korm' })
  @IsOptional()
  @IsString()
  @Matches(/^[a-z0-9][a-z0-9_-]{1,50}$/)
  tenantSlug?: string;

  @ApiProperty({ example: 'Aarav Mehta' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  ownerName!: string;

  @ApiProperty({ example: 'owner@irontemple.in' })
  @IsEmail()
  @MaxLength(254)
  adminEmail!: string;

  @ApiProperty({ example: '9876543210' })
  @IsString()
  @Matches(/^[0-9+\- ]{7,20}$/)
  phone!: string;

  @ApiPropertyOptional({ example: 'INR', default: 'INR' })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Z]{3}$/)
  currency?: string;

  @ApiPropertyOptional({ example: 'Asia/Kolkata', default: 'Asia/Kolkata' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  timezone?: string;

  @ApiPropertyOptional({ enum: GymBillingCycle, default: GymBillingCycle.MONTHLY })
  @IsOptional()
  @IsEnum(GymBillingCycle)
  billingCycle?: GymBillingCycle;

  @ApiPropertyOptional({ enum: ['TRIAL', 'PAID'], default: 'TRIAL' })
  @IsOptional()
  @IsString()
  startType?: 'TRIAL' | 'PAID';

  @ApiPropertyOptional({ example: 'PRO', default: 'TRIAL' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  planId?: string;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(2147483647)
  memberCount?: number;

  @ApiPropertyOptional({ default: 14 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(365)
  trialDays?: number;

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

  @ApiPropertyOptional({
    description: 'Sensitive PII encrypted via AES-256-GCM before DB persistence (Rule 53).',
  })
  @IsOptional()
  @IsString()
  @Matches(/^[0-9]{12}$/)
  aadharNumber?: string;

  @ApiPropertyOptional({
    description: 'Optional initial owner ADMIN password (scrypt-hashed, never persisted plaintext or logged).',
  })
  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  @Matches(OWNER_PASSWORD_POLICY, {
    message: 'temporaryPassword must include uppercase, lowercase, number, and special character.',
  })
  temporaryPassword?: string;
}
