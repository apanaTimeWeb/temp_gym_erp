// RESPONSIBILITY: OpenAPI response DTO schema for GET /api/v1/trainer/trainer_dashboard/stats (Rules 82A, 116).
// FLOW: @ApiResponse decorator on QueryController -> Swagger/MCP schema generation.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class TrainerDashboardProfileResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiPropertyOptional()
  shiftStart?: string;

  @ApiPropertyOptional()
  shiftEnd?: string;
}

export class TrainerDashboardStatsResponseDto {
  @ApiProperty()
  todaysSessions!: number;

  @ApiProperty()
  completedSessions!: number;

  @ApiProperty()
  pendingSessions!: number;

  @ApiProperty()
  myMembersCount!: number;

  @ApiProperty()
  todaysAttendance!: number;

  @ApiProperty()
  pendingWorkoutPlans!: number;

  @ApiProperty()
  memberGoalCompletionRate!: number;

  @ApiProperty({ type: [Object] })
  goalCompletionTrend!: Array<{ month: string; rate: number }>;

  @ApiProperty({ type: [Object] })
  recentMemberProgress!: Array<{ id: string; name: string; detail: string; time: string }>;

  @ApiProperty({ type: [Object] })
  upcomingSessions!: Array<{ id: string; name: string; time: string; type: string }>;

  @ApiProperty({ type: [Object] })
  membersByPlan!: Array<{ plan: string; count: number }>;

  @ApiProperty({ type: [Object] })
  recentMembers!: Array<{ id: string; name: string; plan: string; status: string; joinDate: string }>;

  @ApiProperty({ type: TrainerDashboardProfileResponseDto })
  trainerProfile!: TrainerDashboardProfileResponseDto;
}
