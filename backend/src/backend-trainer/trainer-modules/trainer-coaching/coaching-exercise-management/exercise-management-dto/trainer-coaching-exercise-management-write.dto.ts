// RESPONSIBILITY: Validates POST/PATCH exercise payloads matching FE schema and PG column limits (Rules 3, 12, 37).
// FLOW: CommandController -> ValidationPipe(whitelist, forbidNonWhitelisted) -> Orchestrator.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { ArrayMaxSize, IsArray, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

import { TRAINER_EXERCISE_BOUNDS } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-constants/trainer-coaching-exercise-management.constants';

/** Request DTO for POST /api/v1/trainer/trainer_workout/exercises. */
export class CreateTrainerExerciseDto {
  @ApiProperty({ minLength: TRAINER_EXERCISE_BOUNDS.NAME_MIN, maxLength: TRAINER_EXERCISE_BOUNDS.NAME_MAX })
  @IsString() @MinLength(TRAINER_EXERCISE_BOUNDS.NAME_MIN) @MaxLength(TRAINER_EXERCISE_BOUNDS.NAME_MAX)
  name!: string;

  @ApiProperty({ minLength: TRAINER_EXERCISE_BOUNDS.MUSCLE_MIN, maxLength: TRAINER_EXERCISE_BOUNDS.MUSCLE_MAX })
  @IsString() @MinLength(TRAINER_EXERCISE_BOUNDS.MUSCLE_MIN) @MaxLength(TRAINER_EXERCISE_BOUNDS.MUSCLE_MAX)
  muscle!: string;

  @ApiPropertyOptional({ maxLength: TRAINER_EXERCISE_BOUNDS.CATEGORY_MAX })
  @IsOptional() @IsString() @MaxLength(TRAINER_EXERCISE_BOUNDS.CATEGORY_MAX)
  category?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional() @IsArray() @ArrayMaxSize(20) @IsString({ each: true }) @MaxLength(TRAINER_EXERCISE_BOUNDS.MUSCLE_MAX, { each: true })
  muscleGroup?: string[];

  @ApiPropertyOptional({ maxLength: TRAINER_EXERCISE_BOUNDS.EQUIPMENT_MAX })
  @IsOptional() @IsString() @MaxLength(TRAINER_EXERCISE_BOUNDS.EQUIPMENT_MAX)
  equipment?: string;

  @ApiProperty({ example: 'Beginner', description: 'Beginner | Intermediate | Advanced (or SCREAMING_SNAKE_CASE).' })
  @IsString() @MaxLength(40)
  difficulty!: string;

  @ApiPropertyOptional({ maxLength: TRAINER_EXERCISE_BOUNDS.INSTRUCTIONS_MAX })
  @IsOptional() @IsString() @MaxLength(TRAINER_EXERCISE_BOUNDS.INSTRUCTIONS_MAX)
  instructions?: string;
}

/** Partial update DTO for PATCH /api/v1/trainer/trainer_workout/exercises/:id. */
export class UpdateTrainerExerciseDto {
  @ApiPropertyOptional({ minLength: TRAINER_EXERCISE_BOUNDS.NAME_MIN, maxLength: TRAINER_EXERCISE_BOUNDS.NAME_MAX })
  @IsOptional() @IsString() @MinLength(TRAINER_EXERCISE_BOUNDS.NAME_MIN) @MaxLength(TRAINER_EXERCISE_BOUNDS.NAME_MAX)
  name?: string;

  @ApiPropertyOptional({ minLength: TRAINER_EXERCISE_BOUNDS.MUSCLE_MIN, maxLength: TRAINER_EXERCISE_BOUNDS.MUSCLE_MAX })
  @IsOptional() @IsString() @MinLength(TRAINER_EXERCISE_BOUNDS.MUSCLE_MIN) @MaxLength(TRAINER_EXERCISE_BOUNDS.MUSCLE_MAX)
  muscle?: string;

  @ApiPropertyOptional({ maxLength: TRAINER_EXERCISE_BOUNDS.CATEGORY_MAX })
  @IsOptional() @IsString() @MaxLength(TRAINER_EXERCISE_BOUNDS.CATEGORY_MAX)
  category?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional() @IsArray() @ArrayMaxSize(20) @IsString({ each: true }) @MaxLength(TRAINER_EXERCISE_BOUNDS.MUSCLE_MAX, { each: true })
  muscleGroup?: string[];

  @ApiPropertyOptional({ maxLength: TRAINER_EXERCISE_BOUNDS.EQUIPMENT_MAX })
  @IsOptional() @IsString() @MaxLength(TRAINER_EXERCISE_BOUNDS.EQUIPMENT_MAX)
  equipment?: string;

  @ApiPropertyOptional({ example: 'Intermediate' })
  @IsOptional() @IsString() @MaxLength(40)
  difficulty?: string;

  @ApiPropertyOptional({ maxLength: TRAINER_EXERCISE_BOUNDS.INSTRUCTIONS_MAX })
  @IsOptional() @IsString() @MaxLength(TRAINER_EXERCISE_BOUNDS.INSTRUCTIONS_MAX)
  instructions?: string;
}
