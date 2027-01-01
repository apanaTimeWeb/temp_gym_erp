// RESPONSIBILITY: Validated command DTOs for logging a new referral (Rules 10, 46, 67, 109).
// FLOW: Global ValidationPipe (whitelist, forbidNonWhitelisted, transform) -> CommandController -> Orchestrator.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  Min,
} from 'class-validator';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import {
  REFERRAL_LIMITS,
  REFERRAL_PATTERNS,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-constants/manager-referrals-rewards.constants';
import { ReferralRewardType } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-repositories/referral.entity';

const trimStr = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

const sanitizeText = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? sanitizePlainText(value) : value;

/** Payload matching FE `managerReferralFormSchema` (+ optional reward policy metadata). */
export class CreateReferralDto {
  @ApiProperty({ example: 'Arjun Sharma', minLength: 2, maxLength: 120 })
  @Transform(sanitizeText)
  @IsString()
  @Length(REFERRAL_LIMITS.NAME_MIN, REFERRAL_LIMITS.NAME_MAX)
  referrerName!: string;

  @ApiProperty({ example: 'M001', description: 'Referrer member UUID or branch member_code.' })
  @Transform(trimStr)
  @IsString()
  @Length(1, REFERRAL_LIMITS.REFERRER_ID_MAX)
  referrerId!: string;

  @ApiProperty({ example: 'Vikram Singh', minLength: 2, maxLength: 120 })
  @Transform(sanitizeText)
  @IsString()
  @Length(REFERRAL_LIMITS.NAME_MIN, REFERRAL_LIMITS.NAME_MAX)
  refereeName!: string;

  @ApiProperty({ example: '9876543210', description: 'Valid 10-digit Indian phone number.' })
  @Transform(trimStr)
  @IsString()
  @Matches(REFERRAL_PATTERNS.PHONE_IN, { message: 'Phone number must be a valid 10-digit number' })
  refereePhone!: string;

  @ApiPropertyOptional({ description: 'Optional TENANT_DB.referral_sources UUID.' })
  @IsOptional()
  @IsUUID()
  sourceId?: string;

  @ApiPropertyOptional({ enum: ReferralRewardType, default: ReferralRewardType.CASH })
  @IsOptional()
  @IsEnum(ReferralRewardType)
  rewardType?: ReferralRewardType;

  @ApiPropertyOptional({ example: 0, description: 'Optional non-negative integer minor units (Rule 109).' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(REFERRAL_LIMITS.MAX_REWARD_MINOR)
  rewardMinor?: number;

  @ApiPropertyOptional({ example: 'INR', description: 'Optional ISO-4217 uppercase 3-letter currency code.' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @Matches(REFERRAL_PATTERNS.ISO_CURRENCY)
  currency?: string;
}
