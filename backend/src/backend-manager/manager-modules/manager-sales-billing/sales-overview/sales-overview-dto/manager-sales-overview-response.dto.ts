// RESPONSIBILITY: Swagger/OpenAPI response DTOs matching FE sales_overview Zod schemas 1:1 (Rules 67, 82A).
// FLOW: QueryController @ApiResponse -> documents canonical integer minor-unit payloads.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Monthly revenue point (integer minor units). */
export class SalesOverviewPointDto {
  @ApiProperty({ example: '2026-06' })
  month!: string;

  @ApiProperty({ example: 6500000 })
  revenue!: number;

  @ApiProperty({ example: 900000 })
  storeRevenue!: number;

  @ApiProperty({ example: 25 })
  newMembers!: number;
}

/** Response payload for GET /api/v1/manager/sales/overview. */
export class SalesOverviewResponseDto {
  @ApiProperty({ type: [SalesOverviewPointDto] })
  monthlyRevenue!: SalesOverviewPointDto[];
}

/** Per-plan membership report item (integer minor units). */
export class SalesMembershipReportItemDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 'Annual Plan' })
  name!: string;

  @ApiProperty({ example: 'Annual Plan' })
  plan!: string;

  @ApiProperty({ example: 42 })
  totalMembers!: number;

  @ApiProperty({ example: 35 })
  activeMembers!: number;

  @ApiProperty({ example: 1500000 })
  revenue!: number;

  @ApiProperty({ example: 1800000 })
  receivable!: number;

  @ApiProperty({ example: 1500000 })
  received!: number;

  @ApiProperty({ example: 300000 })
  remaining!: number;

  @ApiProperty({ example: 0 })
  refund!: number;
}

/** Aggregate totals across all matching plans. */
export class SalesMembershipTotalsDto {
  @ApiProperty({ example: 35 })
  activeCount!: number;

  @ApiProperty({ example: 1500000 })
  revenue!: number;

  @ApiProperty({ example: 1800000 })
  totalReceivable!: number;

  @ApiProperty({ example: 1500000 })
  totalReceived!: number;

  @ApiProperty({ example: 300000 })
  remaining!: number;

  @ApiProperty({ example: 0 })
  refunds!: number;
}

/** Response payload for GET /api/v1/manager/sales/membership-report. */
export class SalesMembershipReportResponseDto {
  @ApiProperty({ type: [SalesMembershipReportItemDto] })
  report!: SalesMembershipReportItemDto[];

  @ApiProperty({ type: SalesMembershipTotalsDto })
  totals!: SalesMembershipTotalsDto;

  @ApiProperty({ example: 4 })
  total!: number;

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 10 })
  limit!: number;
}

/** Embedded plan descriptor on all-memberships snapshot. */
export class SalesPlanSummaryDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Annual Plan' })
  name!: string;

  @ApiProperty({ example: 'GOLD' })
  tier!: string;
}

/** Response payload for GET /api/v1/manager/sales/pending-payments. */
export class SalesPendingPaymentsResponseDto {
  @ApiProperty({ type: [Object] })
  members!: Record<string, unknown>[];

  @ApiProperty({ description: 'Monetary sum of pendingAmount in minor units (FE §19).', example: 700000 })
  total!: number;

  @ApiProperty({ description: 'Total matching pending-payment member count.', example: 2 })
  totalCount!: number;

  @ApiPropertyOptional({ example: 1 })
  page?: number;

  @ApiPropertyOptional({ example: 10 })
  limit?: number;
}

/** Response payload for GET /api/v1/manager/sales/all-memberships. */
export class SalesAllMembershipsResponseDto {
  @ApiProperty({ type: [Object] })
  members!: Record<string, unknown>[];

  @ApiProperty({ example: 42 })
  total!: number;

  @ApiPropertyOptional({ example: 1 })
  page?: number;

  @ApiPropertyOptional({ example: 10 })
  limit?: number;
}
