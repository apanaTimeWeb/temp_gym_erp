// RESPONSIBILITY: Validated query & command DTOs for exercise-library (Rules 10, 12, 67, 117).
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  Length,
  MaxLength,
} from 'class-validator';

import { PaginationQueryDto } from '@/core/dtos/pagination-query.dto';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import { EXERCISE_LIMITS } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-constants/manager-exercise-library.constants';
import { ExerciseDifficulty } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-repositories/exercise.entity';

const trimStr = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

const sanitizeText = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? sanitizePlainText(value) : value;

const sanitizeTextArray = ({ value }: { value: unknown }): unknown =>
  Array.isArray(value)
    ? value.map((item) => (typeof item === 'string' ? sanitizePlainText(item) : item))
    : value;

export class ManagerExerciseListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Search by exercise name, muscle group, or equipment.' })
  @IsOptional()
  @Transform(trimStr)
  @IsString()
  @MaxLength(EXERCISE_LIMITS.MAX_SEARCH_LEN)
  search?: string;

  @ApiPropertyOptional({ enum: ExerciseDifficulty, description: 'Difficulty filter (`ALL` = unfiltered).' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' && value.trim().toUpperCase() === 'ALL'
      ? undefined
      : typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsEnum(ExerciseDifficulty)
  level?: ExerciseDifficulty;
}

export class ManagerExerciseFormatQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'], default: 'json' })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

export class CreateExerciseDto {
  @ApiProperty({ example: 'Barbell Squat', minLength: 2, maxLength: 120 })
  @Transform(sanitizeText)
  @IsString()
  @Length(EXERCISE_LIMITS.NAME_MIN, EXERCISE_LIMITS.NAME_MAX)
  name!: string;

  @ApiProperty({ example: ['Quads', 'Glutes'], type: [String] })
  @Transform(sanitizeTextArray)
  @IsArray()
  @ArrayMaxSize(EXERCISE_LIMITS.MAX_MUSCLE_ITEMS)
  @IsString({ each: true })
  @Length(1, EXERCISE_LIMITS.MUSCLE_MAX, { each: true })
  muscleGroup!: string[];

  @ApiPropertyOptional({ example: 'Barbell', maxLength: 80 })
  @IsOptional()
  @Transform(sanitizeText)
  @IsString()
  @MaxLength(EXERCISE_LIMITS.EQUIPMENT_MAX)
  equipment?: string;

  @ApiPropertyOptional({ enum: ExerciseDifficulty, default: ExerciseDifficulty.BEGINNER })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsEnum(ExerciseDifficulty)
  difficulty?: ExerciseDifficulty;

  @ApiPropertyOptional({ example: 'Strength', maxLength: 64 })
  @IsOptional()
  @Transform(sanitizeText)
  @IsString()
  @MaxLength(EXERCISE_LIMITS.CATEGORY_MAX)
  category?: string;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @Transform(sanitizeText)
  @IsString()
  @MaxLength(EXERCISE_LIMITS.INSTRUCTIONS_MAX)
  instructions?: string;
}

export class UpdateExerciseDto extends PartialType(CreateExerciseDto) {}
