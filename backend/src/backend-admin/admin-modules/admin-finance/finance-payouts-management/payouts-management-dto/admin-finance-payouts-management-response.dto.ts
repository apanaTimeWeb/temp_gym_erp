// RESPONSIBILITY: Safe OpenAPI/Swagger response DTO schemas for finance-payouts-management (Rules 12, 82A, 109, 116).
// FLOW: QueryController declares @ApiResponse({ type }) -> accurate OpenAPI contract without raw entity leaks.

import { ApiProperty } from '@nestjs/swagger';

import { PayoutStatus } from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-repositories/payout.entity';

import type {
  PayoutsKpiWire,
  PayoutWire,
  PnLEntryWire,
} from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-types/admin-finance-payouts-management.types';

export class PayoutResponseDto implements PayoutWire {
  @ApiProperty() id!: string;
  @ApiProperty() branchId!: string;
  @ApiProperty() gymId!: string;
  @ApiProperty() branchName!: string;
  @ApiProperty() gymName!: string;
  @ApiProperty() recipientName!: string;
  @ApiProperty({ nullable: true }) month!: string | null;
  @ApiProperty() amountMinor!: number;
  @ApiProperty() grossRevenue!: number;
  @ApiProperty() grossRevenueMinor!: string;
  @ApiProperty() staffPayroll!: number;
  @ApiProperty() staffPayrollMinor!: string;
  @ApiProperty() operationalExpenses!: number;
  @ApiProperty() operationalExpensesMinor!: string;
  @ApiProperty() platformFee!: number;
  @ApiProperty() platformFeeMinor!: string;
  @ApiProperty() netProfit!: number;
  @ApiProperty() netProfitMinor!: string;
  @ApiProperty({ example: 'INR' }) currency!: string;
  @ApiProperty({ enum: PayoutStatus }) payoutStatus!: PayoutStatus;
  @ApiProperty({ nullable: true }) referenceCode!: string | null;
  @ApiProperty({ nullable: true }) paidOn!: string | null;
  @ApiProperty({ nullable: true }) approvedBy!: string | null;
  @ApiProperty({ nullable: true }) approvedAt!: string | null;
  @ApiProperty({ nullable: true }) rejectionReason!: string | null;
}

export class PnLEntryResponseDto implements PnLEntryWire {
  @ApiProperty() branchId!: string;
  @ApiProperty() gymId!: string;
  @ApiProperty() branchName!: string;
  @ApiProperty() gymName!: string;
  @ApiProperty({ example: '2026-12' }) month!: string;
  @ApiProperty({ example: 'INR' }) currency!: string;
  @ApiProperty() revenue!: number;
  @ApiProperty() revenueMinor!: string;
  @ApiProperty() cogs!: number;
  @ApiProperty() grossProfit!: number;
  @ApiProperty() grossProfitMinor!: string;
  @ApiProperty() staffCost!: number;
  @ApiProperty() staffCostMinor!: string;
  @ApiProperty() rentUtilities!: number;
  @ApiProperty() marketing!: number;
  @ApiProperty() miscExpenses!: number;
  @ApiProperty() ebitda!: number;
  @ApiProperty() ebitdaMinor!: string;
  @ApiProperty() tax!: number;
  @ApiProperty() taxMinor!: string;
  @ApiProperty() netProfit!: number;
  @ApiProperty() netProfitMinor!: string;
}

export class PayoutsKpiResponseDto implements PayoutsKpiWire {
  @ApiProperty() totalNetProfit!: number;
  @ApiProperty() totalNetProfitMinor!: string;
  @ApiProperty() totalGrossRevenue!: number;
  @ApiProperty() totalGrossRevenueMinor!: string;
  @ApiProperty() totalExpenses!: number;
  @ApiProperty() totalExpensesMinor!: string;
  @ApiProperty() pendingPayouts!: number;
  @ApiProperty({ example: 'INR' }) currency!: string;
  @ApiProperty() hasMixedCurrencies!: boolean;
}
