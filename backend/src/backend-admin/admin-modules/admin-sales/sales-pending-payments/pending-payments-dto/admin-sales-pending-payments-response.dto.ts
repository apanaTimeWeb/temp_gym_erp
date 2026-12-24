// RESPONSIBILITY: Swagger/OpenAPI response DTOs for GET /api/v1/admin/sales/pending-payments.
// FLOW: QueryController @ApiResponse -> OpenAPI schema documentation.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SalesPendingItemDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) memberId!: string;
  @ApiProperty({ example: 'Ravi Verma' }) name!: string;
  @ApiProperty({ example: 'r***@example.com' }) email!: string;
  @ApiProperty({ example: '••••••3210' }) phone!: string;
  @ApiProperty({ example: 'MALE' }) gender!: string;
  @ApiProperty({ example: 'Andheri East' }) branch!: string;
  @ApiProperty({ format: 'uuid' }) planId!: string;
  @ApiProperty({ example: 'Annual Pro' }) plan!: string;
  @ApiProperty({ example: 'ANNUAL' }) billingCycle!: string;
  @ApiProperty({ example: 'INR' }) currencyCode!: string;
  @ApiProperty({ enum: ['PENDING', 'OVERDUE'], example: 'OVERDUE' }) status!: string;
  @ApiProperty({ example: '2026-11-01' }) joinDate!: string;
  @ApiProperty({ example: '2026-12-10' }) expiryDate!: string;
  @ApiProperty({ example: 0 }) paidAmount!: number;
  @ApiProperty({ example: '0' }) paidAmountMinor!: string;
  @ApiProperty({ example: 18000 }) pendingAmount!: number;
  @ApiProperty({ example: '18000' }) pendingAmountMinor!: string;
  @ApiProperty({ example: 14 }) daysOverdue!: number;
  @ApiPropertyOptional() photo?: string;
  @ApiProperty({ example: '2026-12-01T10:00:00.000Z' }) createdAt!: string;
}

export class SalesPendingPaginationMetaDto {
  @ApiProperty({ example: 1 }) page!: number;
  @ApiProperty({ example: 10 }) limit!: number;
  @ApiProperty({ example: 5 }) total!: number;
  @ApiProperty({ example: 1 }) totalPages!: number;
}

export class SalesPendingDataDto {
  @ApiProperty({ type: [SalesPendingItemDto] }) members!: SalesPendingItemDto[];
  @ApiProperty({ example: 5 }) total!: number;
  @ApiProperty({ type: SalesPendingPaginationMetaDto }) meta!: SalesPendingPaginationMetaDto;
}

export class SalesPendingResponseDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty({ example: 'Pending payments fetched successfully.' }) message!: string;
  @ApiProperty({ type: SalesPendingDataDto }) data!: SalesPendingDataDto;
  @ApiProperty({ format: 'uuid' }) requestId!: string;
}
