// RESPONSIBILITY: Validates query parameters for churned-members list and churn-kpis endpoints (Rules 12, 37, 94, 117).
// FLOW: GET /api/v1/manager/communications/{churned-members,churn-kpis} -> ValidationPipe -> QueryController.

import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Max, MaxLength } from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';

import {
  CHURN_REASON_WIRE_VALUES,
  CHURN_RECOVERY_LIMITS,
} from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-constants/manager-communications-churn-recovery.constants';
import {
  normalizeOptionalSearch,
  normalizeReasonFilter,
} from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-domain/manager-communications-churn-recovery.domain';

import type { ChurnReasonWire } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-types/manager-communications-churn-recovery.types';

/** Format-only query DTO supporting ?format=json|rag on KPI endpoint. */
export class ChurnRecoveryFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

/** Query DTO for GET /api/v1/manager/communications/churned-members (limit defaults to 100 for unpaginated FE). */
export class ChurnedMembersQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ default: CHURN_RECOVERY_LIMITS.DEFAULT_LIMIT, maximum: CHURN_RECOVERY_LIMITS.MAX_LIMIT })
  @IsOptional()
  @Max(CHURN_RECOVERY_LIMITS.MAX_LIMIT)
  override limit = CHURN_RECOVERY_LIMITS.DEFAULT_LIMIT;

  @ApiPropertyOptional({ description: 'Optional case-insensitive member name search.', maxLength: CHURN_RECOVERY_LIMITS.MAX_SEARCH_LENGTH })
  @Transform(({ value }: { value: unknown }) => normalizeOptionalSearch(value))
  @IsOptional()
  @IsString()
  @MaxLength(CHURN_RECOVERY_LIMITS.MAX_SEARCH_LENGTH)
  search?: string;

  @ApiPropertyOptional({ enum: CHURN_REASON_WIRE_VALUES, description: 'Optional churn reason filter (blank or "all" ignored).' })
  @Transform(({ value }: { value: unknown }) => normalizeReasonFilter(value))
  @IsOptional()
  @IsIn(CHURN_REASON_WIRE_VALUES)
  reason?: ChurnReasonWire;
}
