// RESPONSIBILITY: Swagger/OpenAPI response schema for GET /api/v1/manager/dashboard/stats (Rule 116).
// FLOW: QueryController @ApiResponse -> OpenAPI documentation matching frontend managerDashboardOverviewStatsSchema 1:1.

import { ApiProperty } from '@nestjs/swagger';

/** OpenAPI schema for aggregated manager dashboard overview stats. */
export class ManagerDashboardOverviewStatsResponseDto {
  @ApiProperty({ minimum: 0 }) totalMembers!: number;
  @ApiProperty({ minimum: 0 }) activeMembers!: number;
  @ApiProperty({ minimum: 0 }) newMembersThisMonth!: number;
  @ApiProperty({ description: 'Net settled revenue in integer minor units (Rule 109 & 118).' }) totalRevenue!: number;
  @ApiProperty({ description: 'Current month net settled revenue in integer minor units.' }) monthlyRevenue!: number;
  @ApiProperty({ description: 'Outstanding dues in integer minor units.' }) pendingPayments!: number;
  @ApiProperty({ minimum: 0 }) totalStaff!: number;
  @ApiProperty({ minimum: 0 }) activeStaff!: number;
  @ApiProperty({ minimum: 0 }) totalProducts!: number;
  @ApiProperty({ minimum: 0 }) lowStockCount!: number;
  @ApiProperty({ minimum: 0 }) totalInquiries!: number;
  @ApiProperty({ minimum: 0 }) newInquiries!: number;
  @ApiProperty({ minimum: 0 }) todayAttendance!: number;
  @ApiProperty({ type: Object }) trainerAttendance!: { present: number; total: number };
  @ApiProperty({ type: [Object] }) memberGrowth!: Array<{ month: string; count: number }>;
  @ApiProperty({ type: [Object] }) revenueChart!: Array<{ month: string; revenue: number }>;
  @ApiProperty({ type: [Object] }) membersByPlan!: Array<{ plan: string; count: number }>;
  @ApiProperty({ type: Object }) membersByStatus!: { active: number; pending: number; expired: number };
  @ApiProperty({ type: [Object] }) recentMembers!: unknown[];
  @ApiProperty({ minimum: 0 }) totalRecentMembers!: number;
  @ApiProperty({ type: [Object] }) recentPayments!: unknown[];
  @ApiProperty({ type: [Object] }) pendingPaymentsList!: unknown[];
  @ApiProperty({ type: [Object] }) expiringMemberships!: unknown[];
  @ApiProperty() churnRate!: number;
  @ApiProperty() revenueGrowthPercent!: number;
  @ApiProperty() todayCollection!: number;
  @ApiProperty({ minimum: 0 }) frozenMembershipsCount!: number;
  @ApiProperty() totalPTRevenue!: number;
}
