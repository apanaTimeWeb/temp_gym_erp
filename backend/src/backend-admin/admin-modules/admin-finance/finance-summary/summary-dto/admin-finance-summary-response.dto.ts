// RESPONSIBILITY: Swagger/OpenAPI response DTO classes for GET /api/v1/admin/finance/summary (Rules 67, 82A, 109, 118).
// FLOW: OpenAPI metadata & contract docs.

import { ApiProperty } from '@nestjs/swagger';

import { FIN_SUMMARY_RANGES } from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-constants/admin-finance-summary.constants';

import type { FinanceSummaryRange } from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-types/admin-finance-summary.types';

export class FinanceSummaryByMethodCompatDto {
  @ApiProperty() UPI!: number;
  @ApiProperty() Cash!: number;
  @ApiProperty() Card!: number;
  @ApiProperty() NetBanking!: number;
}

export class FinanceSummaryMethodBreakdownDto {
  @ApiProperty() method!: string;
  @ApiProperty() amount!: number;
  @ApiProperty() amountMinor!: string;
  @ApiProperty() count!: number;
}

export class FinanceSummarySeriesPointDto {
  @ApiProperty({ example: '2026-12' }) month!: string;
  @ApiProperty() revenue!: number;
  @ApiProperty() revenueMinor!: string;
}

export class FinanceSummaryDataDto {
  @ApiProperty({ example: 'INR' }) currency!: string;
  @ApiProperty({ enum: FIN_SUMMARY_RANGES }) range!: FinanceSummaryRange;
  @ApiProperty({ nullable: true }) periodStart!: string | null;
  @ApiProperty({ nullable: true }) periodEnd!: string | null;
  @ApiProperty() totalRevenue!: number;
  @ApiProperty() totalRevenueMinor!: string;
  @ApiProperty() monthlyRevenue!: number;
  @ApiProperty() monthlyRevenueMinor!: string;
  @ApiProperty() pendingAmount!: number;
  @ApiProperty() pendingAmountMinor!: string;
  @ApiProperty() totalPayments!: number;
  @ApiProperty() totalExpenses!: number;
  @ApiProperty() totalExpensesMinor!: string;
  @ApiProperty() approvedExpensesMinor!: string;
  @ApiProperty() totalPayrollMinor!: string;
  @ApiProperty() periodExpensesMinor!: string;
  @ApiProperty() periodPayrollMinor!: string;
  @ApiProperty() periodNetProfitMinor!: string;
  @ApiProperty() netProfit!: number;
  @ApiProperty() netProfitMinor!: string;
  @ApiProperty() otherMethodsMinor!: string;
  @ApiProperty({ type: FinanceSummaryByMethodCompatDto }) revenueByMethod!: FinanceSummaryByMethodCompatDto;
  @ApiProperty({ type: [FinanceSummaryMethodBreakdownDto] }) revenueByMethodBreakdown!: FinanceSummaryMethodBreakdownDto[];
  @ApiProperty({ type: [FinanceSummarySeriesPointDto] }) monthlyData!: FinanceSummarySeriesPointDto[];
}

export class FinanceSummaryResponseDto {
  @ApiProperty({ example: true }) success!: true;
  @ApiProperty() message!: string;
  @ApiProperty({ type: FinanceSummaryDataDto }) data!: FinanceSummaryDataDto;
  @ApiProperty() requestId!: string;
}
