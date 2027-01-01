// RESPONSIBILITY: Swagger OpenAPI response DTOs for finance-revenue-report (Rules 67, 82A, 109).
// FLOW: QueryController @ApiResponse -> OpenAPI schema.

import { ApiProperty } from '@nestjs/swagger';

export class RevenueByGymResponseDto {
  @ApiProperty({ format: 'uuid' }) gymId!: string;
  @ApiProperty() gymName!: string;
  @ApiProperty({ example: 'INR' }) currency!: string;
  @ApiProperty() revenue!: number;
  @ApiProperty() revenueMinor!: string;
  @ApiProperty() expenses!: number;
  @ApiProperty() expensesMinor!: string;
  @ApiProperty() profit!: number;
  @ApiProperty() profitMinor!: string;
  @ApiProperty({ enum: ['UP', 'DOWN', 'FLAT'] }) trend!: 'UP' | 'DOWN' | 'FLAT';
  @ApiProperty() trendPercent!: number;
}

export class RevenueByMethodResponseDto {
  @ApiProperty() method!: string;
  @ApiProperty() amount!: number;
  @ApiProperty() amountMinor!: string;
  @ApiProperty() count!: number;
}

export class RevenueByPlanResponseDto {
  @ApiProperty() planName!: string;
  @ApiProperty() amount!: number;
  @ApiProperty() amountMinor!: string;
  @ApiProperty() count!: number;
}

export class MonthlyRevenueResponseDto {
  @ApiProperty({ example: '2026-12' }) month!: string;
  @ApiProperty() revenue!: number;
  @ApiProperty() revenueMinor!: string;
  @ApiProperty() expenses!: number;
  @ApiProperty() expensesMinor!: string;
  @ApiProperty() profit!: number;
  @ApiProperty() profitMinor!: string;
}

export class RevenueKpisResponseDto {
  @ApiProperty({ example: 'INR' }) currency!: string;
  @ApiProperty() totalRevenue!: number;
  @ApiProperty() totalRevenueMinor!: string;
  @ApiProperty() totalExpenses!: number;
  @ApiProperty() totalExpensesMinor!: string;
  @ApiProperty() netProfit!: number;
  @ApiProperty() netProfitMinor!: string;
  @ApiProperty() totalMembers!: number;
  @ApiProperty() newMembers!: number;
  @ApiProperty() avgAttendanceRate!: number;
  @ApiProperty() totalPayroll!: number;
  @ApiProperty() totalPayrollMinor!: string;
}

export class RevenueReportResponseDto {
  @ApiProperty({ type: [RevenueByGymResponseDto] }) revenueByGym!: RevenueByGymResponseDto[];
  @ApiProperty({ type: [RevenueByMethodResponseDto] }) revenueByMethod!: RevenueByMethodResponseDto[];
  @ApiProperty({ type: [RevenueByPlanResponseDto] }) revenueByPlan!: RevenueByPlanResponseDto[];
  @ApiProperty({ type: [MonthlyRevenueResponseDto] }) monthlyRevenue!: MonthlyRevenueResponseDto[];
  @ApiProperty({ type: RevenueKpisResponseDto }) kpis!: RevenueKpisResponseDto;
}

export class RevenueBranchRefResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() code!: string;
}
