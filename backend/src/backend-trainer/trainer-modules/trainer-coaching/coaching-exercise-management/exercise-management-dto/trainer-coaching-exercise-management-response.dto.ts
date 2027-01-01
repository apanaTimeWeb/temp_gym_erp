// RESPONSIBILITY: OpenAPI response DTO descriptors matching FE Zod envelope schemas 1:1 (Rules 12, 28, 82, 116).
// FLOW: Swagger/OpenAPI docs & controller response contracts.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Single exercise item matching FE TrainerWorkoutExerciseSchema. */
export class TrainerExerciseResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() name!: string;
  @ApiPropertyOptional() category?: string;
  @ApiProperty({ type: [String] }) muscleGroup!: string[];
  @ApiPropertyOptional() equipment?: string;
  @ApiProperty({ example: 'Beginner' }) difficulty!: string;
  @ApiPropertyOptional() instructions?: string;
  @ApiProperty({ example: true }) isActive!: boolean;
}

/** Envelope descriptor for DELETE returning strictly data: null. */
export class TrainerExerciseDeleteEnvelopeDto {
  @ApiProperty({ example: true }) success!: true;
  @ApiProperty({ example: 'Exercise deleted.' }) message!: string;
  @ApiProperty({ nullable: true, example: null, type: Object }) data!: null;
  @ApiProperty({ format: 'uuid' }) requestId!: string;
}
