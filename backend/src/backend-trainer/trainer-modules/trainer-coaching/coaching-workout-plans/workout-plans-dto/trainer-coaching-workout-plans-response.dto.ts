// RESPONSIBILITY: OpenAPI/Swagger response DTO classes matching canonical ApiSuccess<T> shapes for workout plans (Rules 82A, 116).
// FLOW: Controllers @ApiResponse -> Swagger metadata generation.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Single workout plan response schema. */
export class TrainerWorkoutPlanResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() level!: string;
  @ApiProperty() days!: number;
  @ApiProperty() exercises!: number;
  @ApiProperty() focus!: string;
  @ApiProperty() duration!: string;
  @ApiProperty({ type: [String] }) tags!: string[];
  @ApiPropertyOptional() goal?: string;
  @ApiPropertyOptional() startDate?: string;
  @ApiPropertyOptional() endDate?: string;
  @ApiPropertyOptional() instructions?: string;
  @ApiPropertyOptional() assignedMemberId?: string;
  @ApiProperty() isActive!: boolean;
}

/** Assigned member option schema. */
export class TrainerWorkoutAssignedMemberResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
}

/** Assign workout result schema. */
export class TrainerWorkoutAssignResultResponseDto {
  @ApiProperty() workoutPlanId!: string;
  @ApiProperty({ type: [String] }) assignedMemberIds!: string[];
}

/** Canonical delete envelope matching FE Zod z.null(). */
export class TrainerWorkoutPlanDeleteEnvelopeDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty() message!: string;
  @ApiProperty({ type: 'object', additionalProperties: false, nullable: true, example: null }) data!: null;
  @ApiProperty() requestId!: string;
}
