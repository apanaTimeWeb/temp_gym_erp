// RESPONSIBILITY: Swagger OpenAPI response DTOs for finance-branch-profit-and-loss (Rules 67, 82A, 109).
// FLOW: QueryController @ApiResponse -> OpenAPI schema.

import { ApiProperty } from '@nestjs/swagger';

export class BranchRevenueBreakdownDto {
  @ApiProperty() memberships!: number;
  @ApiProperty() ptSessions!: number;
  @ApiProperty() products!: number;
  @ApiProperty() other!: number;
}

export class BranchExpenseBreakdownDto {
  @ApiProperty() rent!: number;
  @ApiProperty() salaries!: number;
  @ApiProperty() utilities!: number;
  @ApiProperty() maintenance!: number;
  @ApiProperty() marketing!: number;
}

export class BranchPnlRecordResponseDto {
  @ApiProperty({ format: 'uuid' }) branchId!: string;
  @ApiProperty() branchName!: string;
  @ApiProperty() location!: string;
  @ApiProperty({ example: 'INR' }) currency!: string;
  @ApiProperty() revenue!: number;
  @ApiProperty() revenueMinor!: string;
  @ApiProperty() expenses!: number;
  @ApiProperty() expensesMinor!: string;
  @ApiProperty() netProfit!: number;
  @ApiProperty() netProfitMinor!: string;
  @ApiProperty() marginPct!: number;
  @ApiProperty({ enum: ['PROFITABLE', 'BREAKEVEN', 'LOSS'] }) status!: 'PROFITABLE' | 'BREAKEVEN' | 'LOSS';
  @ApiProperty() momDelta!: number;
  @ApiProperty({ type: BranchRevenueBreakdownDto }) revenueBreakdown!: BranchRevenueBreakdownDto;
  @ApiProperty({ type: BranchExpenseBreakdownDto }) expenseBreakdown!: BranchExpenseBreakdownDto;
}
