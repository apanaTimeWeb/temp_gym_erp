// RESPONSIBILITY: Validated query & command DTOs for workout-plan-management (Rules 10, 12, 67, 117).
// FLOW: HTTP request -> GlobalValidationPipe -> ManagerWorkoutPlan*Dto -> Controller -> Service.
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
  Validate,
  ValidatorConstraint,
  type ValidatorConstraintInterface,
} from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import { WORKOUT_PLAN_LIMITS } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-constants/manager-workout-plan-management.constants';
import { isValidWorkoutDaysValue } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-domain/manager-workout-plan-management.domain';
import { WorkoutPlanLevel } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-repositories/workout-plan.entity';

import type { WorkoutDayWire } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-types/manager-workout-plan-management.types';

const trimStr = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

const sanitizeText = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? sanitizePlainText(value) : value;

const sanitizeTextArray = ({ value }: { value: unknown }): unknown =>
  Array.isArray(value) ? value.map((item) => (typeof item === 'string' ? sanitizePlainText(item) : item)) : value;

const normalizeLevelFilter = ({ value }: { value: unknown }): unknown => {
  if (typeof value !== 'string') return value;
  const upper = value.trim().toUpperCase();
  return upper === '' || upper === 'ALL' ? undefined : upper;
};

@ValidatorConstraint({ name: 'isValidWorkoutDays', async: false })
class IsValidWorkoutDaysConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return isValidWorkoutDaysValue(value);
  }

  defaultMessage(): string {
    return 'days must be an integer (1..365) or a valid array of WorkoutDay objects.';
  }
}

export class ManagerWorkoutPlanListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Maximum number of records per page (matches FE MANAGER_ITEMS_PER_PAGE=10).', minimum: 1, maximum: 100, default: WORKOUT_PLAN_LIMITS.DEFAULT_LIMIT })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  override limit: number = WORKOUT_PLAN_LIMITS.DEFAULT_LIMIT;

  @ApiPropertyOptional({ description: 'Search by plan name, focus, duration, or tags.' })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @MaxLength(WORKOUT_PLAN_LIMITS.MAX_SEARCH_LEN)
  search?: string;

  @ApiPropertyOptional({ enum: WorkoutPlanLevel, description: 'Level filter (empty string or `ALL` = unfiltered).' })
  @IsOptional()
  @Transform(normalizeLevelFilter)
  @IsEnum(WorkoutPlanLevel)
  level?: WorkoutPlanLevel;
}

export class ManagerWorkoutPlanFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class CreateWorkoutPlanDto {
  @ApiProperty({ example: 'Hypertrophy Upper/Lower', minLength: 2, maxLength: 140 })
  @Transform(sanitizeText)
  @IsString()
  @Length(WORKOUT_PLAN_LIMITS.NAME_MIN, WORKOUT_PLAN_LIMITS.NAME_MAX)
  name!: string;

  @ApiProperty({ enum: WorkoutPlanLevel, default: WorkoutPlanLevel.BEGINNER })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsEnum(WorkoutPlanLevel)
  level!: WorkoutPlanLevel;

  @ApiProperty({ description: 'Day count (1..365) or structured WorkoutDay[] array.', example: 4 })
  @Validate(IsValidWorkoutDaysConstraint)
  days!: number | WorkoutDayWire[];

  @ApiProperty({ example: 24, minimum: 1, maximum: 500 })
  @Type(() => Number)
  @IsInt()
  @Min(WORKOUT_PLAN_LIMITS.EXERCISES_MIN)
  @Max(WORKOUT_PLAN_LIMITS.EXERCISES_MAX)
  exercises!: number;

  @ApiProperty({ example: 'Muscle Gain', minLength: 2, maxLength: 80 })
  @Transform(sanitizeText)
  @IsString()
  @Length(WORKOUT_PLAN_LIMITS.FOCUS_MIN, WORKOUT_PLAN_LIMITS.FOCUS_MAX)
  focus!: string;

  @ApiProperty({ example: '8 weeks', minLength: 2, maxLength: 40 })
  @Transform(sanitizeText)
  @IsString()
  @Length(WORKOUT_PLAN_LIMITS.DURATION_MIN, WORKOUT_PLAN_LIMITS.DURATION_MAX)
  duration!: string;

  @ApiPropertyOptional({ example: ['hypertrophy', 'strength'], type: [String] })
  @IsOptional()
  @Transform(sanitizeTextArray)
  @IsArray()
  @ArrayMaxSize(WORKOUT_PLAN_LIMITS.MAX_TAGS)
  @IsString({ each: true })
  @Length(1, WORKOUT_PLAN_LIMITS.TAG_MAX_LEN, { each: true })
  tags?: string[];

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateWorkoutPlanDto extends PartialType(CreateWorkoutPlanDto) {}
