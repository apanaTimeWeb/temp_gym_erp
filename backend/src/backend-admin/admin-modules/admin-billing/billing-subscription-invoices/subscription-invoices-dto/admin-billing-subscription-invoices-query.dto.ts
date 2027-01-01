// RESPONSIBILITY: Validated query DTO for GET /api/v1/admin/subscriptions/fetchInvoices (Rules 12, 46, 94, 117).
// FLOW: HTTP Query -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

import { SUB_INVOICES_PAGINATION } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-constants/admin-billing-subscription-invoices.constants';

function trimStr({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export class ListSubscriptionInvoicesQueryDto {
  @ApiPropertyOptional({ default: SUB_INVOICES_PAGINATION.DEFAULT_PAGE, maximum: SUB_INVOICES_PAGINATION.MAX_PAGE })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(SUB_INVOICES_PAGINATION.MAX_PAGE)
  page?: number = SUB_INVOICES_PAGINATION.DEFAULT_PAGE;

  @ApiPropertyOptional({ default: SUB_INVOICES_PAGINATION.DEFAULT_LIMIT, maximum: SUB_INVOICES_PAGINATION.MAX_LIMIT })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(SUB_INVOICES_PAGINATION.MAX_LIMIT)
  limit?: number = SUB_INVOICES_PAGINATION.DEFAULT_LIMIT;

  @ApiPropertyOptional({ description: 'ALL | DRAFT | ISSUED | PAID | OVERDUE | FAILED | VOID' })
  @IsOptional() @Transform(trimStr) @IsString() @MaxLength(16)
  status?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
