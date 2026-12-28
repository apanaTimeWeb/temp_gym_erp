// RESPONSIBILITY: Validated read query DTOs for assigned-workout-plans (Rules 10, 12, 94, 117).
// FLOW: HTTP query -> GlobalValidationPipe -> ManagerAssignedWorkoutPlansListQueryDto -> QueryController -> QueryService.
import { ApiPropertyOptional } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';

import { ASSIGNED_WORKOUT_PLANS_LIMITS } from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-constants/manager-assigned-workout-plans.constants';
import {
  toOptionalBooleanQuery,
  trimStr,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-domain/manager-assigned-workout-plans.domain';

export class ManagerAssignedWorkoutPlansListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: ASSIGNED_WORKOUT_PLANS_LIMITS.DEFAULT_LIMIT })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  override limit: number = ASSIGNED_WORKOUT_PLANS_LIMITS.DEFAULT_LIMIT;

  @ApiPropertyOptional({ description: 'Optional search by member name or workout plan title.' })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @MaxLength(ASSIGNED_WORKOUT_PLANS_LIMITS.MAX_SEARCH_LEN)
  search?: string;

  @ApiPropertyOptional({ description: 'When true, returns only assignments without an elapsed end_date.' })
  @IsOptional()
  @Transform(toOptionalBooleanQuery)
  @IsBoolean()
  activeOnly?: boolean;
}
