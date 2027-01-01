// RESPONSIBILITY: Swagger/OpenAPI response DTOs for GET /api/v1/admin/sales/membership-report.
// FLOW: QueryController @ApiResponse -> OpenAPI schema documentation.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SalesMemReportItemDto {
  @ApiProperty({ example: 1 }) id!: number;
  @ApiProperty({ format: 'uuid' }) planId!: string;
  @ApiProperty({ example: 'Gold Annual' }) name!: string;
  @ApiProperty({ example: 'Gold Annual' }) plan!: string;
  @ApiProperty({ example: 'INR' }) currencyCode!: string;
  @ApiProperty({ example: 42 }) totalMembers!: number;
  @ApiProperty({ example: 38 }) activeMembers!: number;
  @ApiProperty({ example: 420000 }) revenue!: number;
  @ApiProperty({ example: '420000' }) revenueMinor!: string;
  @ApiProperty({ example: 500000 }) receivable!: number;
  @ApiProperty({ example: '500000' }) receivableMinor!: string;
  @ApiProperty({ example: 420000 }) received!: number;
  @ApiProperty({ example: '420000' }) receivedMinor!: string;
  @ApiProperty({ example: 80000 }) remaining!: number;
  @ApiProperty({ example: '80000' }) remainingMinor!: string;
  @ApiProperty({ example: 0 }) refund!: number;
  @ApiProperty({ example: '0' }) refundMinor!: string;
  @ApiProperty({ example: false }) refundAttributed!: boolean;
  @ApiProperty({ example: 7 }) renewalCount!: number;
  @ApiPropertyOptional({ example: 'INSTAGRAM' }) referralSource?: string;
  @ApiPropertyOptional({ example: 'NEWYEAR20' }) couponCode?: string;
}

export class SalesMemReportTotalsDto {
  @ApiProperty({ example: 'INR' }) currencyCode!: string;
  @ApiProperty({ example: 38 }) activeCount!: number;
  @ApiProperty({ example: 410000 }) revenue!: number;
  @ApiProperty({ example: '410000' }) revenueMinor!: string;
  @ApiProperty({ example: 500000 }) totalReceivable!: number;
  @ApiProperty({ example: '500000' }) totalReceivableMinor!: string;
  @ApiProperty({ example: 420000 }) totalReceived!: number;
  @ApiProperty({ example: '420000' }) totalReceivedMinor!: string;
  @ApiProperty({ example: 80000 }) remaining!: number;
  @ApiProperty({ example: '80000' }) remainingMinor!: string;
  @ApiProperty({ example: 10000 }) refunds!: number;
  @ApiProperty({ example: '10000' }) refundsMinor!: string;
  @ApiProperty({ example: false }) refundAttributedByPlan!: boolean;
}

export class SalesMemReportDataDto {
  @ApiProperty({ type: [SalesMemReportItemDto] }) report!: SalesMemReportItemDto[];
  @ApiProperty({ type: SalesMemReportTotalsDto }) totals!: SalesMemReportTotalsDto;
}

export class SalesMemReportResponseDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty({ example: 'Membership report fetched successfully.' }) message!: string;
  @ApiProperty({ type: SalesMemReportDataDto }) data!: SalesMemReportDataDto;
  @ApiProperty({ format: 'uuid' }) requestId!: string;
}
