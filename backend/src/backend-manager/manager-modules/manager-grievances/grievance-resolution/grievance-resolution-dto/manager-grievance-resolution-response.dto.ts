// RESPONSIBILITY: OpenAPI/Swagger response DTO schemas for grievance-resolution endpoints (Rules 12, 116).
// FLOW: Controllers @ApiResponse({ type: ... }) -> Swagger schema generation.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  GrievanceCategory,
  GrievanceStatus,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-repositories/grievance.entity';

/** Swagger schema representing a single GrievanceTicket response record. */
export class GrievanceTicketResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  memberId?: string;

  @ApiProperty({ example: 'Rahul Sharma' })
  memberName!: string;

  @ApiProperty({ enum: GrievanceCategory, example: GrievanceCategory.HYGIENE })
  category!: GrievanceCategory;

  @ApiProperty({ example: 'Washroom smells bad and no handwash' })
  subject!: string;

  @ApiProperty({ example: 'Washroom smells bad and no handwash' })
  issue!: string;

  @ApiProperty({ enum: GrievanceStatus, example: GrievanceStatus.OPEN })
  status!: GrievanceStatus;

  @ApiProperty({ example: '2026-12-26T08:30:00.000Z' })
  loggedAt!: string;

  @ApiPropertyOptional({ example: '2026-12-26T12:00:00.000Z' })
  resolvedAt?: string;

  @ApiPropertyOptional({ example: 'Cleaned and restocked handwash.' })
  resolutionNote?: string;
}

/** Swagger schema representing branch grievance KPI counters. */
export class GrievanceStatsResponseDto {
  @ApiProperty({ example: 12 })
  total!: number;

  @ApiProperty({ example: 4 })
  open!: number;

  @ApiProperty({ example: 3 })
  resolving!: number;

  @ApiProperty({ example: 1 })
  investigating!: number;

  @ApiProperty({ example: 1 })
  resolved!: number;

  @ApiProperty({ example: 3 })
  closed!: number;
}

/** Swagger schema representing delete confirmation payload. */
export class GrievanceDeleteResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;
}
