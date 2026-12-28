// RESPONSIBILITY: OpenAPI/Swagger response DTOs for manager reports-overview (Rule 116).
// FLOW: QueryController -> @ApiResponse({ type }) -> Swagger specification.

import { ApiProperty } from '@nestjs/swagger';

/** Serialized KPI block for GET /api/v1/manager/reports/summary. */
export class ReportsKpiResponseDto {
  @ApiProperty({ description: 'Rule 118 net settled revenue (integer minor units)' })
  totalRevenue!: number;

  @ApiProperty()
  totalMembers!: number;

  @ApiProperty()
  avgAttendanceRate!: number;

  @ApiProperty({ description: 'Rule 118 APPROVED expenses strictly (integer minor units)' })
  totalExpenses!: number;

  @ApiProperty({ description: 'totalRevenue - totalExpenses (may be negative)' })
  netProfit!: number;

  @ApiProperty()
  newMembersThisMonth!: number;

  @ApiProperty()
  churnRate!: number;

  @ApiProperty()
  activeMembers!: number;
}

/** Serialized ReportSummary envelope data shape. */
export class ReportsSummaryResponseDto {
  @ApiProperty({ type: ReportsKpiResponseDto })
  kpis!: ReportsKpiResponseDto;

  @ApiProperty({ type: [Object] })
  revenueData!: Array<Record<string, unknown>>;

  @ApiProperty({ type: [Object] })
  attendanceData!: Array<Record<string, unknown>>;

  @ApiProperty({ type: [Object] })
  memberChurnData!: Array<Record<string, unknown>>;

  @ApiProperty({ type: [Object] })
  expenseBreakdown!: Array<Record<string, unknown>>;
}
