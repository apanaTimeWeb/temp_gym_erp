// RESPONSIBILITY: Swagger OpenAPI response DTOs for billing-subscriptions-overview (Rules 67, 82A, 109).
// FLOW: QueryController @ApiResponse -> OpenAPI docs.

import { ApiProperty } from '@nestjs/swagger';

export class CurrentSubscriptionResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) planId!: string;
  @ApiProperty() planName!: string;
  @ApiProperty({ enum: ['STARTER', 'GROWTH', 'PRO', 'ENTERPRISE'] }) tier!: string;
  @ApiProperty() monthlyPrice!: number;
  @ApiProperty() monthlyPriceMinor!: string;
  @ApiProperty() annualPrice!: number;
  @ApiProperty() annualPriceMinor!: string;
  @ApiProperty({ example: 'INR' }) currency!: string;
  @ApiProperty({ enum: ['MONTHLY', 'ANNUAL'] }) billingCycle!: string;
  @ApiProperty({ enum: ['TRIAL', 'ACTIVE', 'PAST_DUE', 'EXPIRED', 'CANCELLED'] }) status!: string;
  @ApiProperty() currentPeriodStart!: string;
  @ApiProperty() currentPeriodEnd!: string;
  @ApiProperty() nextBillingDate!: string;
  @ApiProperty() autoRenew!: boolean;
  @ApiProperty() gymCount!: number;
  @ApiProperty() memberLimit!: number;
  @ApiProperty() staffLimit!: number;
  @ApiProperty() storageGb!: number;
}

export class SubscriptionKpisResponseDto {
  @ApiProperty() currentPlan!: string;
  @ApiProperty() monthlySpend!: number;
  @ApiProperty() monthlySpendMinor!: string;
  @ApiProperty() totalInvoices!: number;
  @ApiProperty() nextBillingAmount!: number;
  @ApiProperty() nextBillingAmountMinor!: string;
  @ApiProperty({ example: 'INR' }) currency!: string;
  @ApiProperty() daysUntilRenewal!: number;
  @ApiProperty() savedWithAnnual!: number;
  @ApiProperty() savedWithAnnualMinor!: string;
}
