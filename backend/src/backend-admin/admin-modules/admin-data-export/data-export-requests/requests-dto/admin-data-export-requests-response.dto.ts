// RESPONSIBILITY: Swagger OpenAPI response DTO for POST /api/v1/admin/data-export/requests (Rules 67, 82A, 110).
// FLOW: CommandController @ApiResponse -> OpenAPI docs.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  DataExportFormat,
  DataExportType,
} from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-repositories/data-export-request.entity';

export class DataExportQueuedResponseDto {
  @ApiProperty({ format: 'uuid' }) requestId!: string;
  @ApiProperty({ enum: ['QUEUED', 'PROCESSING', 'COMPLETED'] }) status!: 'QUEUED';
  @ApiProperty({ enum: DataExportType }) dataType!: DataExportType;
  @ApiProperty({ enum: DataExportFormat }) format!: DataExportFormat;
  @ApiProperty({ example: '2026-10-01' }) fromDate!: string;
  @ApiProperty({ example: '2026-10-31' }) toDate!: string;
  @ApiPropertyOptional({ nullable: true, format: 'uuid' }) branchId!: string | null;
  @ApiProperty({ example: '2026-12-26T09:00:00.000Z' }) expiresAt!: string;
}

export class DataExportBranchItemDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: 'Bandra Flagship' }) name!: string;
  @ApiProperty({ example: true }) isPrimary!: boolean;
}
