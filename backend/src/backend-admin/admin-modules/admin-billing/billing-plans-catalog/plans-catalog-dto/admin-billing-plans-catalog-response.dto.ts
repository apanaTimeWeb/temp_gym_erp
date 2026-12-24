// RESPONSIBILITY: OpenAPI/Swagger response DTO schema for membership plans with explicit Rule 109 currency & minor-unit fields.
// FLOW: Controllers declare @ApiResponse({ type }) -> accurate OpenAPI contract without raw entity leaks.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { MembershipPlanTier } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-repositories/membership-plan.entity';

import type { PlanWire } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-types/admin-billing-plans-catalog.types';

/** Swagger schema for a single membership plan record. */
export class PlanResponseDto implements PlanWire {
  @ApiProperty() id!: string;
  @ApiProperty() code!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ nullable: true }) description!: string | null;
  @ApiProperty({ enum: MembershipPlanTier }) tier!: MembershipPlanTier;
  @ApiProperty({ example: 'INR', description: 'ISO-4217 currency code (Rule 109).' }) currency!: string;
  @ApiProperty() durationDays!: number;
  @ApiProperty() price1MonthMinor!: number;
  @ApiProperty() price3MonthMinor!: number;
  @ApiProperty() price6MonthMinor!: number;
  @ApiProperty() price12MonthMinor!: number;
  @ApiPropertyOptional() priceCustomMinor?: number;
  @ApiProperty() joiningFeeMinor!: number;
  @ApiProperty() price1Month!: number;
  @ApiProperty() price3Month!: number;
  @ApiProperty() price6Month!: number;
  @ApiProperty() price12Month!: number;
  @ApiPropertyOptional() priceCustom?: number;
  @ApiProperty() joiningFee!: number;
  @ApiProperty({ type: [String] }) features!: string[];
  @ApiProperty() isActive!: boolean;
  @ApiProperty() freezeAllowed!: boolean;
  @ApiProperty() ptSessionsIncluded!: number;
  @ApiProperty({ description: 'Integer basis points (18% = 1800 bps).' }) taxRateBps!: number;
  @ApiProperty({ description: 'Derived percentage alias for current frontend schema parity.' }) taxRate!: number;
}
