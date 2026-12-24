// RESPONSIBILITY: Swagger OpenAPI response DTOs for dashboard-overview (Rules 67, 82A, 109).
// FLOW: QueryController @ApiResponse -> OpenAPI schema.

import { ApiProperty } from '@nestjs/swagger';

export class DashboardMemberGrowthDto {
  @ApiProperty({ example: '2026-12' }) month!: string;
  @ApiProperty() count!: number;
}

export class DashboardRevenueTrendDto {
  @ApiProperty({ example: '2026-12' }) month!: string;
  @ApiProperty() revenue!: number;
  @ApiProperty() revenueMinor!: string;
  @ApiProperty() profit!: number;
  @ApiProperty() profitMinor!: string;
}

export class DashboardPlanSliceDto {
  @ApiProperty() plan!: string;
  @ApiProperty() count!: number;
}

export class DashboardBranchPerformanceDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() revenue!: number;
  @ApiProperty() revenueMinor!: string;
  @ApiProperty() activeMembers!: number;
  @ApiProperty({ enum: ['UP', 'DOWN', 'FLAT'] }) trend!: 'UP' | 'DOWN' | 'FLAT';
}

export class DashboardSystemAlertDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() message!: string;
  @ApiProperty({ enum: ['HIGH', 'MEDIUM', 'LOW'] }) severity!: 'HIGH' | 'MEDIUM' | 'LOW';
  @ApiProperty() date!: string;
}

export class DashboardExpiringMemberDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() branch!: string;
  @ApiProperty() plan!: string;
  @ApiProperty({ example: '2026-12-30' }) expiryDate!: string;
  @ApiProperty() daysLeft!: number;
}

export class DashboardAttendancePointDto {
  @ApiProperty({ example: '2026-12-24' }) date!: string;
  @ApiProperty() count!: number;
}

export class DashboardStatsResponseDto {
  @ApiProperty() totalMembers!: number;
  @ApiProperty() activeMembers!: number;
  @ApiProperty() newMembersThisMonth!: number;
  @ApiProperty() totalRevenue!: number;
  @ApiProperty() totalRevenueMinor!: string;
  @ApiProperty() monthlyRevenue!: number;
  @ApiProperty() monthlyRevenueMinor!: string;
  @ApiProperty() netProfit!: number;
  @ApiProperty() netProfitMinor!: string;
  @ApiProperty() totalExpenses!: number;
  @ApiProperty() totalExpensesMinor!: string;
  @ApiProperty() pendingPayments!: number;
  @ApiProperty() pendingPaymentsMinor!: string;
  @ApiProperty() totalStaff!: number;
  @ApiProperty() activeStaff!: number;
  @ApiProperty() totalProducts!: number;
  @ApiProperty() lowStockCount!: number;
  @ApiProperty() totalInquiries!: number;
  @ApiProperty() newInquiries!: number;
  @ApiProperty() cancellationRate!: number;
  @ApiProperty() retentionRate!: number;
  @ApiProperty() arpm!: number;
  @ApiProperty() arpmMinor!: string;
  @ApiProperty({ type: [DashboardMemberGrowthDto] }) memberGrowth!: DashboardMemberGrowthDto[];
  @ApiProperty({ type: [DashboardRevenueTrendDto] }) revenueTrend!: DashboardRevenueTrendDto[];
  @ApiProperty({ type: [DashboardPlanSliceDto] }) membersByPlan!: DashboardPlanSliceDto[];
  @ApiProperty({ example: { active: 0, pending: 0, expired: 0 } }) membersByStatus!: { active: number; pending: number; expired: number };
  @ApiProperty({ type: [DashboardBranchPerformanceDto] }) branchLeaderboard!: DashboardBranchPerformanceDto[];
  @ApiProperty({ type: [DashboardSystemAlertDto] }) systemAlerts!: DashboardSystemAlertDto[];
  @ApiProperty() todayAttendance!: number;
  @ApiProperty() expiringThisWeek!: number;
  @ApiProperty() totalInquiriesOpen!: number;
  @ApiProperty() avgAttendance!: number;
  @ApiProperty() renewalsPending!: number;
  @ApiProperty({ type: [DashboardExpiringMemberDto] }) expiringMemberships!: DashboardExpiringMemberDto[];
  @ApiProperty({ type: [DashboardAttendancePointDto] }) attendanceTrend!: DashboardAttendancePointDto[];
  @ApiProperty({ example: 'INR' }) currency!: string;
}
