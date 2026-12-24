// RESPONSIBILITY: Validated query DTO for finance-expenses GET endpoints (Rules 12, 46, 94, 95, 117).
// FLOW: HTTP Query String -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

import {
  EXPENSE_SORT_COLUMN_MAP,
  ExpenseCategoryFilter,
  EXPENSES_LIMITS,
  ExpenseStatusFilter,
  type ExpenseSortDirection,
  type ExpenseSortKey,
} from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-constants/admin-finance-expenses.constants';

const SORT_KEYS = Object.keys(EXPENSE_SORT_COLUMN_MAP) as ExpenseSortKey[];

function trimOpt({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

/** Query DTO for `GET /api/v1/admin/finance/expenses/fetchExpenses` and root `/`. */
export class AdminExpensesListQueryDto {
  @ApiPropertyOptional({ minimum: 1, maximum: EXPENSES_LIMITS.MAX_PAGE, default: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(EXPENSES_LIMITS.MAX_PAGE)
  page?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: EXPENSES_LIMITS.MAX_LIMIT, default: 8 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(EXPENSES_LIMITS.MAX_LIMIT)
  limit?: number;

  @ApiPropertyOptional({ description: 'Optional branch UUID scoped to caller gym (or "ALL").' })
  @IsOptional() @Transform(trimOpt) @IsString() @MaxLength(64)
  branchId?: string;

  @ApiPropertyOptional({ enum: ExpenseCategoryFilter, default: ExpenseCategoryFilter.ALL })
  @IsOptional() @IsEnum(ExpenseCategoryFilter)
  category?: ExpenseCategoryFilter;

  @ApiPropertyOptional({ enum: ExpenseStatusFilter, default: ExpenseStatusFilter.ALL })
  @IsOptional() @IsEnum(ExpenseStatusFilter)
  status?: ExpenseStatusFilter;

  @ApiPropertyOptional({ maxLength: EXPENSES_LIMITS.MAX_SEARCH_LENGTH })
  @IsOptional() @Transform(trimOpt) @IsString() @MaxLength(EXPENSES_LIMITS.MAX_SEARCH_LENGTH)
  search?: string;

  @ApiPropertyOptional({ enum: SORT_KEYS, default: 'date' })
  @IsOptional() @IsIn(SORT_KEYS)
  sortKey?: ExpenseSortKey;

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional() @IsIn(['asc', 'desc'])
  sortDir?: ExpenseSortDirection;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
