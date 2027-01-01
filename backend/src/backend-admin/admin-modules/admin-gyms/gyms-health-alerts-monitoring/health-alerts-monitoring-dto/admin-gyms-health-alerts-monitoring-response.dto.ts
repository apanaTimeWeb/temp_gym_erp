// RESPONSIBILITY: Swagger OpenAPI response DTOs for gyms-health-alerts-monitoring (Rules 67, 82A).
// FLOW: QueryController/CommandController @ApiResponse -> OpenAPI docs.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  GymHealthAlertSeverity,
  GymHealthAlertStatus,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-repositories/gym-health-alert.entity';

export class GymHealthAlertResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) gymId!: string;
  @ApiProperty({ format: 'uuid' }) branchId!: string;
  @ApiProperty() gymName!: string;
  @ApiProperty() branchName!: string;
  @ApiProperty({ example: 'LOW_ATTENDANCE' }) alertType!: string;
  @ApiProperty({ enum: GymHealthAlertSeverity }) severity!: GymHealthAlertSeverity;
  @ApiProperty({ enum: GymHealthAlertStatus }) status!: GymHealthAlertStatus;
  @ApiProperty() title!: string;
  @ApiProperty() description!: string;
  @ApiProperty() metric!: string;
  @ApiProperty() threshold!: string;
  @ApiProperty() detectedAt!: string;
  @ApiPropertyOptional({ nullable: true }) resolvedAt!: string | null;
  @ApiProperty({ example: 'view_details' }) actionKey!: string;
}

export class GymHealthAlertsSummaryResponseDto {
  @ApiProperty() totalAlerts!: number;
  @ApiProperty() criticalAlerts!: number;
  @ApiProperty() warningAlerts!: number;
  @ApiProperty() infoAlerts!: number;
}
