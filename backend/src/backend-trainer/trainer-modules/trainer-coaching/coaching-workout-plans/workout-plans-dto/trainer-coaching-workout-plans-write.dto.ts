// RESPONSIBILITY: Validates write payloads for creating, updating, and assigning trainer workout plans (Rules 10, 46, 59, 82A, 95).
// FLOW: CommandController -> ValidationPipe(whitelist, forbidNonWhitelisted, transform) -> DTO -> Orchestrator.

import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import { TRAINER_WORKOUT_PLAN_BOUNDS } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-constants/trainer-coaching-workout-plans.constants';

const trimPlain = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? sanitizePlainText(value) : value;

const normalizeReps = ({ value }: { value: unknown }): unknown => {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) return String(value);
  return typeof value === 'string' ? sanitizePlainText(value) : value;
};

/** Nested workout exercise row payload stored in plan_json. */
export class TrainerWorkoutPlanExerciseItemDto {
  @ApiPropertyOptional() @IsOptional() @Transform(trimPlain) @IsString() @MaxLength(80)
  exerciseId?: string;

  @ApiProperty() @Transform(trimPlain) @IsString() @MinLength(1) @MaxLength(120)
  name!: string;

  @ApiProperty() @Type(() => Number) @IsInt() @Min(1) @Max(100)
  sets!: number;

  @ApiProperty() @Transform(normalizeReps) @IsString() @MinLength(1) @MaxLength(40)
  reps!: string;

  @ApiPropertyOptional() @IsOptional() @Transform(trimPlain) @IsString() @MaxLength(40)
  weight?: string;

  @ApiPropertyOptional() @IsOptional() @Transform(trimPlain) @IsString() @MaxLength(40)
  restTime?: string;

  @ApiPropertyOptional() @IsOptional() @Transform(trimPlain) @IsString() @MaxLength(40)
  day?: string;

  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(500)
  sortOrder?: number;
}

/** Create workout plan payload matching FE TrainerWorkoutCreateWorkoutPlanSchema. */
export class CreateTrainerWorkoutPlanDto {
  @ApiProperty() @Transform(trimPlain) @IsString()
  @MinLength(TRAINER_WORKOUT_PLAN_BOUNDS.NAME_MIN) @MaxLength(TRAINER_WORKOUT_PLAN_BOUNDS.NAME_MAX)
  name!: string;

  @ApiProperty({ example: 'Beginner' }) @Transform(trimPlain) @IsString() @MinLength(2) @MaxLength(30)
  level!: string;

  @ApiProperty({ minimum: 1, maximum: 7 }) @Type(() => Number) @IsInt()
  @Min(TRAINER_WORKOUT_PLAN_BOUNDS.DAYS_MIN) @Max(TRAINER_WORKOUT_PLAN_BOUNDS.DAYS_MAX)
  days!: number;

  @ApiProperty({ minimum: 0, maximum: 500 }) @Type(() => Number) @IsInt()
  @Min(TRAINER_WORKOUT_PLAN_BOUNDS.EXERCISES_MIN) @Max(TRAINER_WORKOUT_PLAN_BOUNDS.EXERCISES_MAX)
  exercises!: number;

  @ApiProperty() @Transform(trimPlain) @IsString()
  @MinLength(TRAINER_WORKOUT_PLAN_BOUNDS.FOCUS_MIN) @MaxLength(TRAINER_WORKOUT_PLAN_BOUNDS.FOCUS_MAX)
  focus!: string;

  @ApiProperty() @Transform(trimPlain) @IsString()
  @MinLength(TRAINER_WORKOUT_PLAN_BOUNDS.DURATION_MIN) @MaxLength(TRAINER_WORKOUT_PLAN_BOUNDS.DURATION_MAX)
  duration!: string;

  @ApiPropertyOptional({ description: 'Comma-separated tags string or string[].' }) @IsOptional()
  tags?: string | string[];

  @ApiPropertyOptional() @IsOptional() @Transform(trimPlain) @IsString() @MaxLength(TRAINER_WORKOUT_PLAN_BOUNDS.GOAL_TEXT_MAX)
  goal?: string;

  @ApiPropertyOptional({ example: '2026-01-01' }) @IsOptional() @Transform(trimPlain) @IsString() @MaxLength(10)
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-02-28' }) @IsOptional() @Transform(trimPlain) @IsString() @MaxLength(10)
  endDate?: string;

  @ApiPropertyOptional() @IsOptional() @Transform(trimPlain) @IsString() @MaxLength(TRAINER_WORKOUT_PLAN_BOUNDS.INSTRUCTIONS_MAX)
  instructions?: string;

  @ApiPropertyOptional() @IsOptional() @Transform(trimPlain) @IsString() @MaxLength(TRAINER_WORKOUT_PLAN_BOUNDS.ASSIGNED_MEMBER_ID_MAX)
  assignedMemberId?: string;

  @ApiPropertyOptional({ type: [TrainerWorkoutPlanExerciseItemDto] })
  @IsOptional() @IsArray() @ArrayMaxSize(TRAINER_WORKOUT_PLAN_BOUNDS.EXERCISES_MAX)
  @ValidateNested({ each: true }) @Type(() => TrainerWorkoutPlanExerciseItemDto)
  workoutExercises?: TrainerWorkoutPlanExerciseItemDto[];
}

/** Partial update payload matching FE TrainerWorkoutUpdateWorkoutSchema. */
export class UpdateTrainerWorkoutPlanDto extends PartialType(CreateTrainerWorkoutPlanDto) {}

/** Batch assignment payload matching FE TrainerWorkoutAssignPayloadSchema. */
export class AssignTrainerWorkoutPlanDto {
  @ApiProperty({ type: [String], description: 'UUIDs of trainer-assigned members.' })
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(TRAINER_WORKOUT_PLAN_BOUNDS.MAX_ASSIGN_MEMBERS) @IsUUID('all', { each: true })
  memberIds!: string[];
}
