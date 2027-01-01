// RESPONSIBILITY: Validated query DTO for GET /api/v1/trainer/trainer_dashboard/stats (Rules 10, 117).
// FLOW: HTTP Query Params -> GlobalValidationPipe(whitelist, forbidNonWhitelisted, transform) -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

import { TRAINER_DASHBOARD_RANGE_VALUES } from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-constants/trainer-dashboard-overview.constants';

import type { TrainerDashboardRangeValue } from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-constants/trainer-dashboard-overview.constants';

/** Dashboard stats range & RAG format query DTO. */
export class TrainerDashboardStatsQueryDto {
  @ApiPropertyOptional({ enum: TRAINER_DASHBOARD_RANGE_VALUES, default: 'this_month' })
  @IsOptional()
  @IsIn(TRAINER_DASHBOARD_RANGE_VALUES)
  range?: TrainerDashboardRangeValue;

  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  endDate?: string;

  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format: 'json' | 'rag' = 'json';
}
