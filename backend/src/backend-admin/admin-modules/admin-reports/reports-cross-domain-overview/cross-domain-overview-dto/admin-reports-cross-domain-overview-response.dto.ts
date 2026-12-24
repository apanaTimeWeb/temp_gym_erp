// RESPONSIBILITY: Swagger/OpenAPI response DTO classes for GET /api/v1/admin/reports/cross-domain/overview (Rules 67, 82A).
// FLOW: OpenAPI metadata & contract docs.

import { ApiProperty } from '@nestjs/swagger';

export class CrossDomainSummaryDto {
  @ApiProperty({ example: 'INR' }) currencyCode!: string;
  @ApiProperty() totalMonthlyCollectionsMinor!: number;
  @ApiProperty() collectionChangePercent!: number;
  @ApiProperty() activeMemberCount!: number;
  @ApiProperty() netNewMemberCount!: number;
  @ApiProperty() avgCheckInPercent!: number;
  @ApiProperty({ example: '18:00-19:00' }) peakWindowLabel!: string;
  @ApiProperty() networkHealthPercent!: number;
  @ApiProperty() operatingFacilityCount!: number;
}

export class CrossDomainMonthlyTrendDto {
  @ApiProperty({ example: '2026-12' }) month!: string;
  @ApiProperty() revenueMinor!: number;
  @ApiProperty() expensesMinor!: number;
  @ApiProperty() profitMinor!: number;
  @ApiProperty() checkIns!: number;
  @ApiProperty() newMembers!: number;
  @ApiProperty() netGrowth!: number;
}

export class CrossDomainBranchBenchmarkDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() revenueMinor!: number;
  @ApiProperty() activeMembers!: number;
  @ApiProperty() netGrowth!: number;
  @ApiProperty() occupancyPercent!: number;
  @ApiProperty() profitMarginPercent!: number;
}

export class CrossDomainOverviewDataDto {
  @ApiProperty({ type: CrossDomainSummaryDto }) summary!: CrossDomainSummaryDto;
  @ApiProperty({ type: [CrossDomainMonthlyTrendDto] }) monthlyTrends!: CrossDomainMonthlyTrendDto[];
  @ApiProperty({ type: [CrossDomainBranchBenchmarkDto] }) branchBenchmarks!: CrossDomainBranchBenchmarkDto[];
}

export class CrossDomainOverviewResponseDto {
  @ApiProperty({ example: true }) success!: true;
  @ApiProperty() message!: string;
  @ApiProperty({ type: CrossDomainOverviewDataDto }) data!: CrossDomainOverviewDataDto;
  @ApiProperty() requestId!: string;
}
