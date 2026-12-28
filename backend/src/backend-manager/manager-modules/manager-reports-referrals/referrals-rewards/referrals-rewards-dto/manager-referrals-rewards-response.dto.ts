// RESPONSIBILITY: Swagger/OpenAPI response DTOs for referrals-rewards wire contracts (Rules 82A, 109, 116).
// FLOW: Controllers declare @ApiResponse types for generated OpenAPI specs.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  ReferralRewardType,
  ReferralStatus,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-repositories/referral.entity';

/** OpenAPI schema matching FE `ManagerReferral` 1:1 (+ ISO-4217 currency). */
export class ReferralResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Arjun Sharma' })
  referrerName!: string;

  @ApiProperty({ example: 'M001' })
  referrerId!: string;

  @ApiProperty({ example: 'Vikram Singh' })
  refereeName!: string;

  @ApiProperty({ example: '9876543210' })
  refereePhone!: string;

  @ApiProperty({ example: '2026-12-26' })
  dateReferred!: string;

  @ApiProperty({ enum: ReferralStatus })
  status!: ReferralStatus;

  @ApiProperty({ enum: ['PENDING', 'CLAIMED', 'N/A'] })
  rewardStatus!: 'PENDING' | 'CLAIMED' | 'N/A';

  @ApiProperty({ example: 50000, description: 'Integer minor units (Rule 109).' })
  rewardAmount!: number;

  @ApiProperty({ example: 'INR' })
  currency!: string;

  @ApiProperty({ enum: ReferralRewardType })
  rewardType!: ReferralRewardType;

  @ApiPropertyOptional({ example: '2027-01-31' })
  rewardExpiryDate?: string;

  @ApiPropertyOptional({ example: '2026-12-28' })
  conversionDate?: string;

  @ApiPropertyOptional({ example: 'Gold Quarterly' })
  planJoined?: string;
}

/** OpenAPI schema matching FE `ManagerReferralsRewardsKPIs` 1:1 (+ ISO-4217 currency). */
export class ReferralKpisResponseDto {
  @ApiProperty({ example: 12 })
  totalReferrals!: number;

  @ApiProperty({ example: 5 })
  totalConverted!: number;

  @ApiProperty({ example: 2 })
  pendingRewards!: number;

  @ApiProperty({ example: 3 })
  claimedRewards!: number;

  @ApiProperty({ example: 41.7, description: 'Conversion percentage 0..100.' })
  conversionRate!: number;

  @ApiProperty({ example: 150000, description: 'Sum of claimed rewardAmount in integer minor units.' })
  totalRewardsPaidOut!: number;

  @ApiProperty({ example: 'INR' })
  currency!: string;
}
