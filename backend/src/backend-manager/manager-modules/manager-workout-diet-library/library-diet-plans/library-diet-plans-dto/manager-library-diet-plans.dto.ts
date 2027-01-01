// RESPONSIBILITY: Validated query & command DTOs for library-diet-plans (Rules 10, 12, 67, 117).
// FLOW: HTTP request -> GlobalValidationPipe -> ManagerLibraryDietPlan*Dto -> Controller -> Service.
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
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

import { DIET_PLAN_LIMITS } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-constants/manager-library-diet-plans.constants';
import {
  isValidMealsValue,
  normalizeGoalFilter,
  toOptionalBooleanQuery,
  toOptionalInt,
  trimStr,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-domain/manager-library-diet-plans.domain';

const trimPlain = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? sanitizePlainText(value) : value;

import type { DietMealWire } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-types/manager-library-diet-plans.types';

@ValidatorConstraint({ name: 'isValidDietMeals', async: false })
class IsValidDietMealsConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return isValidMealsValue(value);
  }
  defaultMessage(): string {
    return 'meals must be an array (<=50) of non-empty strings or valid DietMeal objects.';
  }
}

export class ManagerDietPlanListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: DIET_PLAN_LIMITS.DEFAULT_LIMIT })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100)
  override limit: number = DIET_PLAN_LIMITS.DEFAULT_LIMIT;

  @ApiPropertyOptional({ description: 'Search by plan name, goal, description, or meals.' })
  @IsOptional() @Transform(trimStr) @IsString() @MaxLength(DIET_PLAN_LIMITS.MAX_SEARCH_LEN)
  search?: string;

  @ApiPropertyOptional({ description: 'Goal filter (empty string or `ALL` = unfiltered).' })
  @IsOptional() @Transform(normalizeGoalFilter) @IsString() @MaxLength(DIET_PLAN_LIMITS.GOAL_MAX)
  goal?: string;

  @ApiPropertyOptional({ description: 'Optional filter for pending trainer deletion requests.' })
  @IsOptional() @Transform(toOptionalBooleanQuery) @IsBoolean()
  deletionRequested?: boolean;
}

export class ManagerDietPlanFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional() @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class CreateDietPlanDto {
  @ApiProperty({ example: 'Lean Weight Loss', minLength: 2, maxLength: 120 })
  @Transform(trimPlain) @IsString() @Length(DIET_PLAN_LIMITS.NAME_MIN, DIET_PLAN_LIMITS.NAME_MAX)
  name!: string;

  @ApiProperty({ example: 'Weight Loss', minLength: 1, maxLength: 60 })
  @Transform(trimPlain) @IsString() @Length(DIET_PLAN_LIMITS.GOAL_MIN, DIET_PLAN_LIMITS.GOAL_MAX)
  goal!: string;

  @ApiPropertyOptional({ example: 1800, minimum: 1, maximum: 1_000_000, nullable: true })
  @IsOptional() @Transform(toOptionalInt) @IsInt() @Min(DIET_PLAN_LIMITS.CALORIES_MIN) @Max(DIET_PLAN_LIMITS.MAX_NUTRIENT_VALUE)
  calories?: number | null;

  @ApiPropertyOptional({ example: 140, minimum: 0, maximum: 1_000_000, nullable: true })
  @IsOptional() @Transform(toOptionalInt) @IsInt() @Min(DIET_PLAN_LIMITS.MACRO_MIN) @Max(DIET_PLAN_LIMITS.MAX_NUTRIENT_VALUE)
  protein?: number | null;

  @ApiPropertyOptional({ example: 180, minimum: 0, maximum: 1_000_000, nullable: true })
  @IsOptional() @Transform(toOptionalInt) @IsInt() @Min(DIET_PLAN_LIMITS.MACRO_MIN) @Max(DIET_PLAN_LIMITS.MAX_NUTRIENT_VALUE)
  carbs?: number | null;

  @ApiPropertyOptional({ example: 50, minimum: 0, maximum: 1_000_000, nullable: true })
  @IsOptional() @Transform(toOptionalInt) @IsInt() @Min(DIET_PLAN_LIMITS.MACRO_MIN) @Max(DIET_PLAN_LIMITS.MAX_NUTRIENT_VALUE)
  fats?: number | null;

  @ApiPropertyOptional({ maxLength: 300, nullable: true })
  @IsOptional() @Transform(trimPlain) @IsString() @MaxLength(DIET_PLAN_LIMITS.DESCRIPTION_MAX)
  description?: string | null;

  @ApiPropertyOptional({ type: [String], description: 'Array (<=50) of meal lines or DietMeal objects.' })
  @IsOptional() @Validate(IsValidDietMealsConstraint)
  meals?: DietMealWire[];

  @ApiPropertyOptional({ default: true })
  @IsOptional() @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional() @IsBoolean()
  deletionRequested?: boolean;

  @ApiPropertyOptional({ maxLength: 500, nullable: true })
  @IsOptional() @Transform(trimPlain) @IsString() @MaxLength(DIET_PLAN_LIMITS.DELETION_REASON_MAX)
  deletionReason?: string | null;
}

export class UpdateDietPlanDto extends PartialType(CreateDietPlanDto) {}
