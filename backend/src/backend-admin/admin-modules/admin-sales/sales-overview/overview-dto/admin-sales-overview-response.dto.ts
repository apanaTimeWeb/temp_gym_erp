// RESPONSIBILITY: Swagger OpenAPI response DTOs for sales-overview endpoints (Rules 67, 82A, 109).
// FLOW: QueryController @ApiResponse -> OpenAPI documentation.

import { ApiProperty } from '@nestjs/swagger';

import { SalesOverviewDateRange } from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-constants/admin-sales-overview.constants';

export class OverviewDataPointResponseDto {
  @ApiProperty({ example: '2026-10-01' }) date!: string;
  @ApiProperty({ example: 450000 }) revenue!: number;
  @ApiProperty({ example: 12 }) newMembers!: number;
  @ApiProperty({ example: '450000' }) revenueMinor!: string;
  @ApiProperty({ example: 'INR' }) currency!: string;
}

export class OverviewCurrencyTotalResponseDto {
  @ApiProperty({ example: 'INR' }) currency!: string;
  @ApiProperty({ example: '450000' }) revenueMinor!: string;
  @ApiProperty({ example: 18 }) transactionCount!: number;
}

export class SalesOverviewDataResponseDto {
  @ApiProperty({ type: [OverviewDataPointResponseDto] }) monthlyRevenue!: OverviewDataPointResponseDto[];
  @ApiProperty({ example: 'INR' }) currency!: string;
  @ApiProperty({ example: false }) hasMixedCurrencies!: boolean;
  @ApiProperty({ type: [OverviewCurrencyTotalResponseDto] }) currencyTotals!: OverviewCurrencyTotalResponseDto[];
  @ApiProperty({ enum: SalesOverviewDateRange }) range!: SalesOverviewDateRange;
  @ApiProperty({ example: '2026-10-01' }) startDate!: string;
  @ApiProperty({ example: '2026-10-31' }) endDate!: string;
  @ApiProperty({ example: 'Asia/Kolkata' }) timezone!: string;
  @ApiProperty({ enum: ['DAY', 'MONTH', 'YEAR'] }) granularity!: 'DAY' | 'MONTH' | 'YEAR';
}

export class ReferralDataPointResponseDto {
  @ApiProperty({ example: 'Instagram' }) source!: string;
  @ApiProperty({ example: 'INSTAGRAM' }) sourceCode!: string;
  @ApiProperty({ example: 450000 }) revenue!: number;
  @ApiProperty({ example: '450000' }) revenueMinor!: string;
  @ApiProperty({ example: 'INR' }) currency!: string;
  @ApiProperty({ example: 7 }) transactionCount!: number;
}
