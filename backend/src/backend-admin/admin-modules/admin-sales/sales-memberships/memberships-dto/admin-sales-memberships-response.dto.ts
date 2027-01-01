// RESPONSIBILITY: Swagger/OpenAPI response DTOs for GET /api/v1/admin/sales/all-memberships.
// FLOW: QueryController @ApiResponse -> OpenAPI schema documentation.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SalesMembershipPlanSummaryDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: 'Annual Pro' }) name!: string;
  @ApiProperty({ example: 'GOLD' }) tier!: string;
}

export class SalesMembershipItemDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) memberId!: string;
  @ApiProperty({ example: 'Aarav Sharma' }) name!: string;
  @ApiProperty({ example: 'a***@example.com' }) email!: string;
  @ApiProperty({ example: '••••••3210' }) phone!: string;
  @ApiProperty({ example: 'MALE' }) gender!: string;
  @ApiProperty({ example: 'Andheri East' }) branch!: string;
  @ApiProperty({ format: 'uuid' }) planId!: string;
  @ApiProperty({ type: SalesMembershipPlanSummaryDto }) plan!: SalesMembershipPlanSummaryDto;
  @ApiProperty({ example: 'ANNUAL' }) billingCycle!: string;
  @ApiProperty({ example: 'INR' }) currencyCode!: string;
  @ApiProperty({ example: 'ACTIVE' }) status!: string;
  @ApiProperty({ example: '2026-12-01' }) joinDate!: string;
  @ApiPropertyOptional({ example: '2026-12-01' }) startDate?: string;
  @ApiProperty({ example: '2027-11-30' }) expiryDate!: string;
  @ApiProperty({ example: 120000 }) paidAmount!: number;
  @ApiProperty({ example: '120000' }) paidAmountMinor!: string;
  @ApiProperty({ example: 0 }) pendingAmount!: number;
  @ApiProperty({ example: '0' }) pendingAmountMinor!: string;
  @ApiPropertyOptional() photo?: string;
  @ApiProperty({ example: '2026-12-01T10:00:00.000Z' }) createdAt!: string;
}

export class SalesMembershipsPaginationMetaDto {
  @ApiProperty({ example: 1 }) page!: number;
  @ApiProperty({ example: 10 }) limit!: number;
  @ApiProperty({ example: 25 }) total!: number;
  @ApiProperty({ example: 3 }) totalPages!: number;
}

export class SalesMembershipsDataDto {
  @ApiProperty({ type: [SalesMembershipItemDto] }) members!: SalesMembershipItemDto[];
  @ApiProperty({ example: 25 }) total!: number;
  @ApiProperty({ type: SalesMembershipsPaginationMetaDto }) meta!: SalesMembershipsPaginationMetaDto;
}

export class SalesMembershipsResponseDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty({ example: 'Sales memberships fetched successfully.' }) message!: string;
  @ApiProperty({ type: SalesMembershipsDataDto }) data!: SalesMembershipsDataDto;
  @ApiProperty({ format: 'uuid' }) requestId!: string;
}
