// RESPONSIBILITY: Swagger/OpenAPI response DTOs for exercise-library (Rules 82A, 116).
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { ExerciseDifficulty } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-repositories/exercise.entity';

export class ExerciseResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ type: [String] }) muscleGroup!: string[];
  @ApiProperty() equipment!: string;
  @ApiProperty({ enum: ExerciseDifficulty }) difficulty!: ExerciseDifficulty;
  @ApiPropertyOptional() category?: string;
  @ApiPropertyOptional() instructions?: string;
}

export class ExerciseListResponseDto {
  @ApiProperty({ type: [ExerciseResponseDto] }) exercises!: ExerciseResponseDto[];
  @ApiProperty() total!: number;
}

export class ExerciseDeleteResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
}
