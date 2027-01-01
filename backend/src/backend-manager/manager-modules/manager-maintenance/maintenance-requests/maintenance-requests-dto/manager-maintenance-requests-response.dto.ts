// RESPONSIBILITY: OpenAPI/Swagger response DTO schemas for maintenance-requests endpoints (Rules 12, 109, 116).
// FLOW: Controllers @ApiResponse({ type: ... }) -> Swagger schema generation.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  MaintenancePriority,
  MaintenanceStatus,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-repositories/maintenance-request.entity';

/** Swagger schema representing a single MaintenanceTicket response record. */
export class MaintenanceTicketResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'AC not cooling' })
  title!: string;

  @ApiProperty({ example: 'AC Unit - Cardio Zone' })
  equipment!: string;

  @ApiProperty({ enum: MaintenanceStatus, example: MaintenanceStatus.OPEN })
  status!: MaintenanceStatus;

  @ApiProperty({ enum: MaintenancePriority, example: MaintenancePriority.HIGH })
  priority!: MaintenancePriority;

  @ApiPropertyOptional({ example: 'CoolTech Services' })
  assignedVendor?: string;

  @ApiPropertyOptional({ example: 150000, description: 'Integer minor units (Rule 109 / FE contract alias).' })
  estimatedCost?: number;

  @ApiPropertyOptional({ example: 150000, description: 'Explicit integer minor units (Rule 109).' })
  estimatedCostMinor?: number;

  @ApiProperty({ example: 'INR' })
  currency!: string;

  @ApiProperty({ example: '2026-12-20T14:30:00.000Z' })
  reportedAt!: string;

  @ApiPropertyOptional({ example: '2026-12-22T11:00:00.000Z' })
  resolvedAt?: string;
}

/** Swagger schema representing branch maintenance KPI counters. */
export class MaintenanceStatsResponseDto {
  @ApiProperty({ example: 8 })
  total!: number;

  @ApiProperty({ example: 3 })
  open!: number;

  @ApiProperty({ example: 2 })
  inProgress!: number;

  @ApiProperty({ example: 2 })
  resolved!: number;

  @ApiProperty({ example: 1 })
  completed!: number;

  @ApiProperty({ example: 0 })
  cancelled!: number;

  @ApiProperty({ example: 350000, description: 'Total open/in-progress estimated cost in integer minor units.' })
  openEstimatedCostMinor!: number;

  @ApiProperty({ example: 'INR' })
  currency!: string;
}

/** Swagger schema representing delete confirmation payload. */
export class MaintenanceDeleteResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;
}
