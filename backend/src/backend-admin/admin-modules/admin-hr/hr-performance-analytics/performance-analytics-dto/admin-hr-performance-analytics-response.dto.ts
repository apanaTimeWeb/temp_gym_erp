// RESPONSIBILITY: Swagger/OpenAPI response DTO classes for GET /api/v1/admin/hr/performance (Rules 67, 82A).
// FLOW: OpenAPI metadata & contract docs.

import { ApiProperty } from '@nestjs/swagger';

export class StaffPerformanceRecordDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() role!: string;
  @ApiProperty() branchName!: string;
  @ApiProperty() sessionsTaken!: number;
  @ApiProperty() ptAssignmentsCount!: number;
  @ApiProperty({ description: 'Honest 0 until member attribution column exists in TENANT_DB' }) membersAdded!: number;
  @ApiProperty({ example: false }) membersAddedAvailable!: boolean;
  @ApiProperty() attendanceLogsCount!: number;
  @ApiProperty() attendancePct!: number;
  @ApiProperty({ description: 'Honest 0 until staff rating/review table exists in TENANT_DB' }) rating!: number;
  @ApiProperty({ example: false }) ratingAvailable!: boolean;
  @ApiProperty({ enum: ['EXCELLENT', 'AVERAGE', 'POOR'] }) status!: 'EXCELLENT' | 'AVERAGE' | 'POOR';
}

export class HrPerformanceResponseDto {
  @ApiProperty({ example: true }) success!: true;
  @ApiProperty() message!: string;
  @ApiProperty({ type: [StaffPerformanceRecordDto] }) data!: StaffPerformanceRecordDto[];
  @ApiProperty() requestId!: string;
}
