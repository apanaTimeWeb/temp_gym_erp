// RESPONSIBILITY: Safe OpenAPI/Swagger response DTO schemas for finance-expenses (Rules 12, 82A, 109, 116, 118).
// FLOW: QueryController declares @ApiResponse({ type }) -> accurate OpenAPI contract without raw entity leaks.

import { ApiProperty } from '@nestjs/swagger';

import {
  ExpensePaymentMode,
  ExpenseStatus,
} from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-repositories/expense.entity';

import type {
  ExpensesListData,
  ExpenseWire,
} from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-types/admin-finance-expenses.types';

export class ExpenseResponseDto implements ExpenseWire {
  @ApiProperty() id!: string;
  @ApiProperty() title!: string;
  @ApiProperty() amount!: number;
  @ApiProperty() amountMinor!: number;
  @ApiProperty() taxAmount!: number;
  @ApiProperty() taxAmountMinor!: number;
  @ApiProperty({ example: 'INR' }) currency!: string;
  @ApiProperty({ example: 'RENT' }) category!: string;
  @ApiProperty() branchId!: string;
  @ApiProperty({ nullable: true }) branchName!: string | null;
  @ApiProperty({ example: '2026-12-01' }) date!: string;
  @ApiProperty({ nullable: true }) notes!: string | null;
  @ApiProperty({ nullable: true }) recordedBy!: string | null;
  @ApiProperty({ nullable: true }) recordedByUserId!: string | null;
  @ApiProperty({ nullable: true }) vendor!: string | null;
  @ApiProperty({ nullable: true }) billNumber!: string | null;
  @ApiProperty({ nullable: true }) approvedBy!: string | null;
  @ApiProperty({ nullable: true }) receiptUrl!: string | null;
  @ApiProperty({ enum: ExpensePaymentMode, nullable: true }) paymentMode!: ExpensePaymentMode | null;
  @ApiProperty({ enum: ExpenseStatus }) status!: ExpenseStatus;
}

export class ExpensesListDataResponseDto implements ExpensesListData {
  @ApiProperty({ type: [ExpenseResponseDto] }) expenses!: ExpenseResponseDto[];
  @ApiProperty() total!: number;
  @ApiProperty() totalAmount!: number;
  @ApiProperty({ example: '10600000' }) totalAmountMinor!: string;
  @ApiProperty({ example: '8500000' }) approvedTotalAmountMinor!: string;
  @ApiProperty({ example: 'INR' }) currency!: string;
  @ApiProperty() hasMixedCurrencies!: boolean;
}
