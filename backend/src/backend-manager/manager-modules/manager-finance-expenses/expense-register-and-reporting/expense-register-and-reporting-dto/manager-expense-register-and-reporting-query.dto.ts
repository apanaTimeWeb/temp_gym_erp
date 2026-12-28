// RESPONSIBILITY: Validates query parameters for GET /api/v1/manager/expenses (+ /stats, /:id) (Rules 12, 37, 117).
// FLOW: HTTP query string -> GlobalValidationPipe -> QueryController -> QueryService.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

import {
  MANAGER_EXPENSE_BOUNDS,
  MANAGER_EXPENSE_RANGES,
  MANAGER_EXPENSE_SORT_COLUMNS,
  type ManagerExpenseRangePreset,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-constants/manager-expense-register-and-reporting.constants';

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const emptyToUndefined = ({ value }: { value: unknown }): unknown => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
};

const normalizeStatusFilter = ({ value }: { value: unknown }): unknown => {
  if (typeof value !== 'string') return value;
  const upper = value.trim().toUpperCase();
  if (upper === '' || upper === 'ALL') return undefined;
  return upper;
};

/** Format-only query DTO for GET /:id (`?format=json|rag`). */
export class ExpenseFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

/** Shared filter query DTO for GET /stats and base of list query. */
export class ExpenseStatsQueryDto extends ExpenseFormatQueryDto {
  @ApiPropertyOptional({ enum: ['PAID', 'PENDING'] })
  @Transform(normalizeStatusFilter)
  @IsOptional()
  @IsIn(['PAID', 'PENDING'])
  status?: 'PAID' | 'PENDING';

  @ApiPropertyOptional({ maxLength: MANAGER_EXPENSE_BOUNDS.CATEGORY_MAX })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_EXPENSE_BOUNDS.CATEGORY_MAX)
  category?: string;

  @ApiPropertyOptional({ maxLength: MANAGER_EXPENSE_BOUNDS.SEARCH_MAX })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(MANAGER_EXPENSE_BOUNDS.SEARCH_MAX)
  search?: string;

  @ApiPropertyOptional({ enum: MANAGER_EXPENSE_RANGES, default: 'all' })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsIn(MANAGER_EXPENSE_RANGES)
  range?: ManagerExpenseRangePreset = 'all';

  @ApiPropertyOptional({ example: '2026-12-01' })
  @Transform(emptyToUndefined)
  @IsOptional()
  @Matches(DATE_ONLY_REGEX)
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @Transform(emptyToUndefined)
  @IsOptional()
  @Matches(DATE_ONLY_REGEX)
  endDate?: string;
}

/** Paginated list query DTO matching FE fetchExpenses params (supports export limit up to 1000). */
export class ExpenseListQueryDto extends ExpenseStatsQueryDto {
  @ApiPropertyOptional({ default: MANAGER_EXPENSE_BOUNDS.DEFAULT_PAGE, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = MANAGER_EXPENSE_BOUNDS.DEFAULT_PAGE;

  @ApiPropertyOptional({ default: MANAGER_EXPENSE_BOUNDS.DEFAULT_LIMIT, minimum: 1, maximum: MANAGER_EXPENSE_BOUNDS.MAX_LIMIT })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MANAGER_EXPENSE_BOUNDS.MAX_LIMIT)
  limit?: number = MANAGER_EXPENSE_BOUNDS.DEFAULT_LIMIT;

  @ApiPropertyOptional({ enum: Object.keys(MANAGER_EXPENSE_SORT_COLUMNS), default: 'date' })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsIn(Object.keys(MANAGER_EXPENSE_SORT_COLUMNS))
  sortBy?: string = 'date';

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' && value.trim() !== '' ? value.trim().toLowerCase() : 'desc',
  )
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc' = 'desc';
}
