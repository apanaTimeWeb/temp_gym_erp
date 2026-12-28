// RESPONSIBILITY: OpenAPI/Swagger response DTOs matching FE Expense & ExpenseStats schemas 1:1 (Rule 116).
// FLOW: Controllers -> @ApiResponse({ type }) -> Swagger spec.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Serialized expense item matching FE managerExpenseSchema. */
export class ManagerExpenseItemResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  category!: string;

  @ApiProperty({ description: 'Integer minor units' })
  amount!: number;

  @ApiProperty({ example: '2026-12-26' })
  date!: string;

  @ApiProperty({ enum: ['PAID', 'PENDING'] })
  status!: 'PAID' | 'PENDING';

  @ApiPropertyOptional()
  referenceNo?: string;

  @ApiPropertyOptional()
  notes?: string;

  @ApiPropertyOptional()
  receiptUrl?: string;

  @ApiProperty()
  createdAt!: string;

  @ApiPropertyOptional()
  updatedAt?: string;

  @ApiPropertyOptional()
  vendorName?: string;

  @ApiPropertyOptional()
  paymentMode?: string;

  @ApiPropertyOptional()
  approvedBy?: string;

  @ApiProperty({ default: false })
  isRecurring!: boolean;

  @ApiPropertyOptional()
  taxAmount?: number;
}

/** Serialized list response payload matching FE managerExpensesListResponseSchema. */
export class ManagerExpenseListResponseDto {
  @ApiProperty({ type: [ManagerExpenseItemResponseDto] })
  expenses!: ManagerExpenseItemResponseDto[];

  @ApiProperty()
  total!: number;

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;
}

/** Serialized stats response payload matching FE managerExpenseStatsSchema. */
export class ManagerExpenseStatsResponseDto {
  @ApiProperty({ description: 'Integer minor units (APPROVED + PENDING + DRAFT)' })
  totalAmount!: number;

  @ApiProperty({ description: 'Integer minor units (APPROVED strictly — Rule 118)' })
  paidAmount!: number;

  @ApiProperty({ description: 'Integer minor units (PENDING + DRAFT)' })
  pendingAmount!: number;

  @ApiProperty({ description: 'Integer minor units in current tenant-TZ month' })
  thisMonthAmount!: number;
}

/** Serialized delete response payload matching FE managerExpenseDeleteResponseSchema. */
export class ManagerExpenseDeleteResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;
}
