// RESPONSIBILITY: Validates write payloads for diet plan CRUD, deletion request, and assignment (Rules 10, 46, 59, 82A).
// FLOW: CommandController -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> DTO -> Orchestrator.

import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import { TRAINER_DIET_BOUNDS } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-constants/trainer-coaching-diet-library-and-assignments.constants';

import type { TrainerDietMealEntry } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-types/trainer-coaching-diet-library-and-assignments.types';

const trimPlain = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? sanitizePlainText(value) : value;

/** Create diet plan payload aligned with TENANT_DB.diet_plans and FE form schema. */
export class CreateTrainerDietPlanDto {
  @ApiProperty() @Transform(trimPlain) @IsString()
  @MinLength(TRAINER_DIET_BOUNDS.NAME_MIN) @MaxLength(TRAINER_DIET_BOUNDS.NAME_MAX)
  name!: string;

  @ApiProperty({ example: 'Weight Loss' }) @Transform(trimPlain) @IsString()
  @MinLength(TRAINER_DIET_BOUNDS.GOAL_MIN) @MaxLength(TRAINER_DIET_BOUNDS.GOAL_MAX)
  goal!: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 1000000 })
  @IsOptional() @Type(() => Number) @IsInt()
  @Min(TRAINER_DIET_BOUNDS.CALORIES_MIN) @Max(TRAINER_DIET_BOUNDS.MACRO_MAX)
  calories?: number;

  @ApiPropertyOptional({ minimum: 0, maximum: 1000000 })
  @IsOptional() @Type(() => Number) @IsInt()
  @Min(TRAINER_DIET_BOUNDS.MACRO_MIN) @Max(TRAINER_DIET_BOUNDS.MACRO_MAX)
  protein?: number;

  @ApiPropertyOptional({ minimum: 0, maximum: 1000000 })
  @IsOptional() @Type(() => Number) @IsInt()
  @Min(TRAINER_DIET_BOUNDS.MACRO_MIN) @Max(TRAINER_DIET_BOUNDS.MACRO_MAX)
  carbs?: number;

  @ApiPropertyOptional({ minimum: 0, maximum: 1000000 })
  @IsOptional() @Type(() => Number) @IsInt()
  @Min(TRAINER_DIET_BOUNDS.MACRO_MIN) @Max(TRAINER_DIET_BOUNDS.MACRO_MAX)
  fats?: number;

  @ApiPropertyOptional({ maxLength: 300 })
  @IsOptional() @Transform(trimPlain) @IsString() @MaxLength(TRAINER_DIET_BOUNDS.DESCRIPTION_MAX)
  description?: string;

  @ApiPropertyOptional({ description: 'Array of meal strings or meal objects.' })
  @IsOptional() @IsArray() @ArrayMaxSize(TRAINER_DIET_BOUNDS.MAX_MEALS)
  meals?: TrainerDietMealEntry[];
}

/** Partial diet plan update DTO excluding server-owned fields. */
export class UpdateTrainerDietPlanDto extends PartialType(CreateTrainerDietPlanDto) {}

/** Trainer deletion-request payload routed for manager approval. */
export class RequestTrainerDietDeletionDto {
  @ApiProperty({ maxLength: 500 }) @Transform(trimPlain) @IsString()
  @MinLength(3) @MaxLength(TRAINER_DIET_BOUNDS.DELETION_REASON_MAX)
  reason!: string;
}

/** Assign diet plan to one trainer-assigned member. */
export class AssignTrainerMemberDietDto {
  @ApiProperty() @IsUUID('all')
  dietPlanId!: string;
}
