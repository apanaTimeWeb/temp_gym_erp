// RESPONSIBILITY: OpenAPI/Swagger response DTO classes matching canonical ApiSuccess<T> shapes for diet library (Rules 82A, 116).
// FLOW: Controllers @ApiResponse -> Swagger metadata generation.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Single diet plan response schema. */
export class TrainerDietPlanResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() goal!: string;
  @ApiPropertyOptional() calories?: number;
  @ApiPropertyOptional() protein?: number;
  @ApiPropertyOptional() carbs?: number;
  @ApiPropertyOptional() fats?: number;
  @ApiPropertyOptional() description?: string;
  @ApiProperty({ type: [Object] }) meals!: unknown[];
  @ApiProperty() isActive!: boolean;
  @ApiPropertyOptional() deletionRequested?: boolean;
  @ApiPropertyOptional() deletionReason?: string;
  @ApiPropertyOptional() createdBy?: string;
}

/** Assigned member response schema. */
export class TrainerDietAssignedMemberResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ nullable: true }) assignedDietPlanId!: string | null;
}
