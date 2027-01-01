// RESPONSIBILITY: Validates create and update mutation payloads mirroring frontend AffiliateSchema 1:1 (Rules 3, 37, 116).
// FLOW: HTTP JSON body -> GlobalValidationPipe (whitelist + forbidNonWhitelisted) -> Orchestrator.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

import {
  AFFILIATE_CURRENCY_PATTERN,
  AFFILIATE_REFERRAL_CODE_PATTERN,
} from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-constants/superadmin-affiliates-management.constants';

const trimString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;
const trimUpper = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim().toUpperCase() : value;

/** Create DTO mirroring frontend AffiliateSchema 1:1. */
export class SuperadminAffiliateCreateDto {
  @ApiProperty({ minLength: 2, maxLength: 80, example: 'Fitness Growth Media' })
  @Transform(trimString)
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name!: string;

  @ApiProperty({ maxLength: 254, example: 'partner@example.com' })
  @Transform(trimString)
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ minLength: 4, maxLength: 16, example: 'PARTNER2026' })
  @Transform(trimUpper)
  @IsString()
  @MinLength(4)
  @MaxLength(16)
  @Matches(AFFILIATE_REFERRAL_CODE_PATTERN, { message: 'referralCode must be alphanumeric' })
  referralCode!: string;

  @ApiPropertyOptional({ description: 'ISO-4217 3-letter currency code', example: 'INR' })
  @Transform(trimUpper)
  @IsOptional()
  @IsString()
  @Matches(AFFILIATE_CURRENCY_PATTERN, { message: 'currency must be a 3-letter ISO-4217 code' })
  currency?: string;

  @ApiPropertyOptional({
    description: 'Commission percentage 0-100 (stored as integer bps)',
    minimum: 0,
    maximum: 100,
  })
  @IsOptional()
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(0)
  @Max(100)
  commissionRate?: number;

  @ApiPropertyOptional({
    description: 'Payout destination string (encrypted at rest — Rule 53)',
    maxLength: 200,
  })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(200)
  payoutDetails?: string;

  @ApiPropertyOptional({
    description: 'Optional structured bank metadata (encrypted at rest — Rule 53)',
  })
  @IsOptional()
  @IsObject()
  bankDetails?: Record<string, unknown> | null;
}

/** Partial update DTO mirroring frontend AffiliateSchema.partial() 1:1. */
export class SuperadminAffiliateUpdateDto {
  @ApiPropertyOptional({ minLength: 2, maxLength: 80 })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name?: string;

  @ApiPropertyOptional({ maxLength: 254 })
  @Transform(trimString)
  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  email?: string;

  @ApiPropertyOptional({ minLength: 4, maxLength: 16 })
  @Transform(trimUpper)
  @IsOptional()
  @IsString()
  @MinLength(4)
  @MaxLength(16)
  @Matches(AFFILIATE_REFERRAL_CODE_PATTERN, { message: 'referralCode must be alphanumeric' })
  referralCode?: string;

  @ApiPropertyOptional({ example: 'INR' })
  @Transform(trimUpper)
  @IsOptional()
  @IsString()
  @Matches(AFFILIATE_CURRENCY_PATTERN, { message: 'currency must be a 3-letter ISO-4217 code' })
  currency?: string;

  @ApiPropertyOptional({ minimum: 0, maximum: 100 })
  @IsOptional()
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(0)
  @Max(100)
  commissionRate?: number;

  @ApiPropertyOptional({ maxLength: 200 })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(200)
  payoutDetails?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  bankDetails?: Record<string, unknown> | null;
}
