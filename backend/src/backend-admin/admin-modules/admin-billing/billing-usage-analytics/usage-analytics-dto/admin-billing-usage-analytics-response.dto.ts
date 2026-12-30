// RESPONSIBILITY: Swagger OpenAPI response DTOs for billing-usage-analytics (Rules 67, 82A, 109).
// FLOW: Controllers @ApiResponse -> OpenAPI docs.

import { ApiProperty } from '@nestjs/swagger';

export class UsageHistoryPointDto {
  @ApiProperty({ example: '2026-12-24' }) date!: string;
  @ApiProperty() membersUsed!: number;
  @ApiProperty() storageUsedGb!: number;
  @ApiProperty() smsUsed!: number;
}

export class UsagePlanCatalogItemDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() code!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ enum: ['STARTER', 'GROWTH', 'PRO', 'ENTERPRISE'] }) planTier!: string;
  @ApiProperty() billingCycle!: string;
  @ApiProperty() priceMinor!: number;
  @ApiProperty() priceMinorString!: string;
  @ApiProperty({ example: 'INR' }) currency!: string;
  @ApiProperty() memberLimit!: number;
  @ApiProperty() staffLimit!: number;
  @ApiProperty() branchLimit!: number;
  @ApiProperty() storageLimitGb!: number;
  @ApiProperty() isCurrent!: boolean;
}

export class UsageAnalyticsResponseDto {
  @ApiProperty({ format: 'uuid' }) tenantId!: string;
  @ApiProperty({ format: 'uuid', required: false }) planId?: string;
  @ApiProperty({ required: false }) planCode?: string;
  @ApiProperty() planName!: string;
  @ApiProperty({ enum: ['STARTER', 'GROWTH', 'PRO', 'ENTERPRISE'] }) planTier!: string;
  @ApiProperty() billingCycleEnd!: string;
  @ApiProperty() monthlyPrice!: number;
  @ApiProperty() monthlyPriceMinor!: string;
  @ApiProperty({ example: 'INR' }) currency!: string;
  @ApiProperty() smsSent!: number;
  @ApiProperty() smsLimit!: number;
  @ApiProperty() databaseGb!: number;
  @ApiProperty() mediaGb!: number;
  @ApiProperty() storageLimitGb!: number;
  @ApiProperty() activeMembers!: number;
  @ApiProperty() memberLimit!: number;
  @ApiProperty() staffCount!: number;
  @ApiProperty() staffLimit!: number;
  @ApiProperty() branchCount!: number;
  @ApiProperty() branchLimit!: number;
  @ApiProperty() apiCallsToday!: number;
  @ApiProperty() apiCallsLimit!: number;
  @ApiProperty({ type: [UsageHistoryPointDto] }) usageHistory!: UsageHistoryPointDto[];
  @ApiProperty({ type: [UsagePlanCatalogItemDto] }) plans!: UsagePlanCatalogItemDto[];
}

export class UsageUpgradeRequestResponseDto {
  @ApiProperty({ format: 'uuid' }) requestId!: string;
  @ApiProperty({ enum: ['STARTER', 'GROWTH', 'PRO', 'ENTERPRISE'] }) planName!: string;
  @ApiProperty({ enum: ['PENDING'] }) status!: 'PENDING';
  @ApiProperty() requestedAt!: string;
}
