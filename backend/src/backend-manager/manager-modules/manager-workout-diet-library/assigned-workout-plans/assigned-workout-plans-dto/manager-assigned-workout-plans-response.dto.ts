// RESPONSIBILITY: Swagger OpenAPI response envelope DTOs for assigned-workout-plans (Rule 116).
import { ApiProperty } from '@nestjs/swagger';

class AssignedWorkoutPlanItemDto {
  @ApiProperty() id!: string;
  @ApiProperty() memberName!: string;
  @ApiProperty() planName!: string;
  @ApiProperty({ description: 'Creator/assigner label (`UNSPECIFIED` until owner table adds assigned_by column).' }) assignedBy!: string;
  @ApiProperty({ example: '2026-09-01', description: 'Civil ISO date (YYYY-MM-DD).' }) startDate!: string;
}

export class AssignedWorkoutPlansListResponseDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty() message!: string;
  @ApiProperty({ type: [AssignedWorkoutPlanItemDto] }) data!: AssignedWorkoutPlanItemDto[];
  @ApiProperty() requestId!: string;
}
