// RESPONSIBILITY: OpenAPI/Swagger response DTO schemas for staff ledger endpoints (Rules 12, 82A, 109, 116).
// FLOW: QueryController declares @ApiResponse({ type }) -> accurate OpenAPI contract without raw entity leaks.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { LedgerEntryDirection } from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-repositories/ledger-entry.entity';

import type {
  FinanceStaffLedgerSummaryWire,
  LedgerEntryWire,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-types/admin-finance-staff-ledger-management.types';

/** Swagger schema for `GET /api/v1/admin/hr/staff/:id/ledger`. */
export class StaffLedgerEntryResponseDto implements LedgerEntryWire {
  @ApiProperty() id!: string;
  @ApiProperty() staffId!: string;
  @ApiProperty() journalId!: string;
  @ApiProperty() date!: string;
  @ApiProperty() type!: string;
  @ApiProperty({ enum: LedgerEntryDirection }) direction!: LedgerEntryDirection;
  @ApiProperty({ example: 'INR' }) currency!: string;
  @ApiProperty() credit!: number;
  @ApiProperty() debit!: number;
  @ApiProperty() balance!: number;
  @ApiProperty() openingBalance!: number;
  @ApiProperty({ description: 'Exact BIGINT minor-unit string.' }) creditMinor!: string;
  @ApiProperty({ description: 'Exact BIGINT minor-unit string.' }) debitMinor!: string;
  @ApiProperty({ description: 'Exact signed BIGINT minor-unit running balance.' }) balanceMinor!: string;
  @ApiProperty({ description: 'Exact signed BIGINT opening balance.' }) openingBalanceMinor!: string;
  @ApiPropertyOptional() notes?: string;
  @ApiPropertyOptional() referenceNo?: string;
  @ApiPropertyOptional() paymentMode?: string;
}

/** Swagger schema for `GET /api/v1/admin/hr/summary`. */
export class FinanceStaffLedgerSummaryResponseDto implements FinanceStaffLedgerSummaryWire {
  @ApiProperty() totalSalaryThisMonth!: number;
  @ApiProperty() totalSalaryPaid!: number;
  @ApiProperty() totalSalaryDue!: number;
  @ApiProperty() totalAdvanceGiven!: number;
  @ApiProperty() pendingPaymentsCount!: number;
  @ApiProperty() totalStaff!: number;
  @ApiProperty() activeStaff!: number;
  @ApiProperty() totalPayrollThisMonth!: number;
  @ApiProperty() paidCount!: number;
  @ApiProperty() pendingCount!: number;
  @ApiProperty() totalSalaryThisMonthMinor!: string;
  @ApiProperty() totalSalaryPaidMinor!: string;
  @ApiProperty() totalSalaryDueMinor!: string;
  @ApiProperty() totalAdvanceGivenMinor!: string;
  @ApiProperty({ example: 'INR' }) currency!: string;
  @ApiProperty() hasMixedCurrencies!: boolean;
  @ApiProperty({ example: '2026-12' }) periodMonth!: string;
}
