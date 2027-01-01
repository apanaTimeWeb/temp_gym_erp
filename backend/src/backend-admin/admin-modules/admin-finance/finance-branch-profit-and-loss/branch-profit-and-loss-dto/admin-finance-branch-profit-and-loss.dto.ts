// RESPONSIBILITY: Validated query DTO for GET /api/v1/admin/finance/branch-pnl (Rules 12, 82A).
// FLOW: HTTP Query -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional } from 'class-validator';

import {
  BRANCH_PNL_PERIODS,
  BRANCH_PNL_SORT_DIRS,
  BRANCH_PNL_SORT_KEYS,
  BRANCH_PNL_STATUS_FILTERS,
  type BranchPnlPeriod,
  type BranchPnlSortDir,
  type BranchPnlSortKey,
  type BranchPnlStatusFilter,
} from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-constants/admin-finance-branch-profit-and-loss.constants';

function trimStr({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export class BranchPnlQueryDto {
  @ApiPropertyOptional({ enum: BRANCH_PNL_PERIODS, default: 'THIS_MONTH' })
  @IsOptional() @Transform(trimStr) @IsIn(BRANCH_PNL_PERIODS)
  period?: BranchPnlPeriod;

  @ApiPropertyOptional({ enum: BRANCH_PNL_STATUS_FILTERS, default: 'ALL' })
  @IsOptional() @Transform(trimStr) @IsIn(BRANCH_PNL_STATUS_FILTERS)
  status?: BranchPnlStatusFilter;

  @ApiPropertyOptional({ enum: BRANCH_PNL_SORT_KEYS, default: 'netProfit' })
  @IsOptional() @Transform(trimStr) @IsIn(BRANCH_PNL_SORT_KEYS)
  sortKey?: BranchPnlSortKey;

  @ApiPropertyOptional({ enum: BRANCH_PNL_SORT_DIRS, default: 'desc' })
  @IsOptional() @Transform(trimStr) @IsIn(BRANCH_PNL_SORT_DIRS)
  sortDir?: BranchPnlSortDir;

  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}
