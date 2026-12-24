// RESPONSIBILITY: Swagger OpenAPI response DTOs for finance-profit-and-loss-report (Rules 67, 82A, 109).
// FLOW: QueryController @ApiResponse -> OpenAPI schema.

import { ApiProperty } from '@nestjs/swagger';

export class PnLRowResponseDto {
  @ApiProperty({ format: 'uuid' }) gymId!: string;
  @ApiProperty() gymName!: string;
  @ApiProperty({ example: 'INR' }) currency!: string;
  @ApiProperty() revenue!: number;
  @ApiProperty() revenueMinor!: string;
  @ApiProperty() membershipRevenue!: number;
  @ApiProperty() membershipRevenueMinor!: string;
  @ApiProperty() storeRevenue!: number;
  @ApiProperty() storeRevenueMinor!: string;
  @ApiProperty() totalExpenses!: number;
  @ApiProperty() totalExpensesMinor!: string;
  @ApiProperty() staffCost!: number;
  @ApiProperty() staffCostMinor!: string;
  @ApiProperty() operationalCost!: number;
  @ApiProperty() operationalCostMinor!: string;
  @ApiProperty() netProfit!: number;
  @ApiProperty() netProfitMinor!: string;
  @ApiProperty() profitMargin!: number;
}

export class PnLKpisResponseDto {
  @ApiProperty({ example: 'INR' }) currency!: string;
  @ApiProperty() totalRevenue!: number;
  @ApiProperty() totalRevenueMinor!: string;
  @ApiProperty() totalExpenses!: number;
  @ApiProperty() totalExpensesMinor!: string;
  @ApiProperty() netProfit!: number;
  @ApiProperty() netProfitMinor!: string;
  @ApiProperty() totalPayroll!: number;
  @ApiProperty() totalPayrollMinor!: string;
}

export class PnLReportResponseDto {
  @ApiProperty({ type: [PnLRowResponseDto] }) pnlSummary!: PnLRowResponseDto[];
  @ApiProperty({ type: PnLKpisResponseDto }) kpis!: PnLKpisResponseDto;
}

export class PnLBranchRefResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() code!: string;
}
