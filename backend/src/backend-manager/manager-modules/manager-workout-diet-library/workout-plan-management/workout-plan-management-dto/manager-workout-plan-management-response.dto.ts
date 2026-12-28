// RESPONSIBILITY: Swagger OpenAPI response envelope DTOs for workout-plan-management (Rule 116).
import { ApiProperty } from '@nestjs/swagger';

import { WorkoutPlanLevel } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-repositories/workout-plan.entity';

class WorkoutPlanItemDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ enum: WorkoutPlanLevel }) level!: WorkoutPlanLevel;
  @ApiProperty({ description: 'Scalar day count or structured day array.' }) days!: number | unknown[];
  @ApiProperty() exercises!: number;
  @ApiProperty() focus!: string;
  @ApiProperty() duration!: string;
  @ApiProperty({ type: [String] }) tags!: string[];
  @ApiProperty() isActive!: boolean;
}

export class WorkoutPlanResponseDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty() message!: string;
  @ApiProperty({ type: WorkoutPlanItemDto }) data!: WorkoutPlanItemDto;
  @ApiProperty() requestId!: string;
}

export class WorkoutPlanListPayloadDto {
  @ApiProperty({ type: [WorkoutPlanItemDto] }) workouts!: WorkoutPlanItemDto[];
  @ApiProperty() total!: number;
}

export class WorkoutPlanListResponseDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty() message!: string;
  @ApiProperty({ type: WorkoutPlanListPayloadDto }) data!: WorkoutPlanListPayloadDto;
  @ApiProperty() requestId!: string;
}

export class WorkoutPlanDeleteResponseDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty() message!: string;
  @ApiProperty({ example: { id: 'uuid' } }) data!: { id: string };
  @ApiProperty() requestId!: string;
}
