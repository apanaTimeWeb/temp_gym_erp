// RESPONSIBILITY: Validated query DTOs for finance-staff-ledger-management GET endpoints (Rules 12, 46, 94, 117).
// FLOW: HTTP Query String -> ValidationPipe(whitelist, forbidNonWhitelisted) -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

import {
  STAFF_LEDGER_SORT_KEYS,
  type StaffLedgerSortDirection,
  type StaffLedgerSortKey,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-constants/admin-finance-staff-ledger-management.constants';

function trimOpt({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

/** Query DTO for `GET /api/v1/admin/hr/summary`. */
export class StaffLedgerSummaryQueryDto {
  @ApiPropertyOptional({ description: 'Optional branch UUID scoped to caller gym (or "all").' })
  @IsOptional() @Transform(trimOpt) @IsString() @MaxLength(64)
  branchId?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

/** Query DTO for `GET /api/v1/admin/hr/staff/:id/ledger`. */
export class StaffLedgerListQueryDto {
  @ApiPropertyOptional({ enum: STAFF_LEDGER_SORT_KEYS, default: 'date' })
  @IsOptional() @IsIn(STAFF_LEDGER_SORT_KEYS)
  sortKey?: StaffLedgerSortKey;

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'asc' })
  @IsOptional() @IsIn(['asc', 'desc'])
  sortDir?: StaffLedgerSortDirection;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
