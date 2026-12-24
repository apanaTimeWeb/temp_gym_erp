// RESPONSIBILITY: Swagger OpenAPI response DTOs for attendance-reports (Rules 67, 82A).
// FLOW: QueryController @ApiResponse -> OpenAPI docs.

import { ApiProperty } from '@nestjs/swagger';

export class AttendanceSummaryRowDto {
  @ApiProperty({ format: 'uuid' }) gymId!: string;
  @ApiProperty() gymName!: string;
  @ApiProperty() avgDailyAttendance!: number;
  @ApiProperty({ example: 'Monday' }) peakDay!: string;
  @ApiProperty() attendanceRate!: number;
  @ApiProperty() totalCheckIns!: number;
}

export class AttendanceHeatmapCellDto {
  @ApiProperty({ format: 'uuid' }) gymId!: string;
  @ApiProperty() gymName!: string;
  @ApiProperty({ example: 'Mon' }) day!: string;
  @ApiProperty() count!: number;
  @ApiProperty() rate!: number;
}

export class AttendanceReportResponseDto {
  @ApiProperty({ type: [AttendanceSummaryRowDto] }) attendanceSummary!: AttendanceSummaryRowDto[];
  @ApiProperty({ type: [AttendanceHeatmapCellDto] }) attendanceHeatmap!: AttendanceHeatmapCellDto[];
}

export class AttendanceReportBranchRefItemDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() name!: string;
}
