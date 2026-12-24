// RESPONSIBILITY: Swagger/OpenAPI response DTOs for GET /api/v1/admin/audit-logs{,/:id,/kpis,/actors}.
// FLOW: QueryController @ApiResponse -> OpenAPI schema documentation.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AuditLogDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: '2026-12-24T10:00:00.000Z' }) timestamp!: string;
  @ApiProperty({ example: 'PERMISSIONS.STAFF.OVERRIDE_UPDATED' }) action!: string;
  @ApiProperty({ example: '99999999-9999-4999-8999-999999999999' }) actor!: string;
  @ApiProperty({ example: 'ADMIN' }) actorRole!: string;
  @ApiProperty({ example: 'staff' }) entityType!: string;
  @ApiProperty({ example: '44444444-4444-4444-8444-444444444441' }) entityId!: string;
  @ApiProperty({ example: 'ALL' }) branchId!: string;
  @ApiProperty({ example: 'PERMISSIONS.STAFF.OVERRIDE_UPDATED on staff (44444444-4444-4444-8444-444444444441)' }) details!: string;
  @ApiProperty({ enum: ['HIGH', 'MEDIUM', 'LOW'], example: 'HIGH' }) severity!: string;
}

export class AuditLogDetailDto extends AuditLogDto {
  @ApiProperty() metadata!: { correlationId: string | null; actorRole: string };
  @ApiPropertyOptional() ipAddress?: string;
  @ApiPropertyOptional() before?: Record<string, unknown>;
  @ApiPropertyOptional() after?: Record<string, unknown>;
}

export class AuditLogKpisDto {
  @ApiProperty({ example: 120 }) totalLogs!: number;
  @ApiProperty({ example: 14 }) actionsToday!: number;
  @ApiProperty({ example: 5 }) uniqueActors!: number;
  @ApiProperty({ example: 9 }) criticalEvents!: number;
}

export class AuditLogListResponseDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty({ example: 'Audit logs fetched successfully.' }) message!: string;
  @ApiProperty({ type: [AuditLogDto] }) data!: AuditLogDto[];
  @ApiProperty({ format: 'uuid' }) requestId!: string;
}

export class AuditLogDetailResponseDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty({ type: AuditLogDetailDto }) data!: AuditLogDetailDto;
  @ApiProperty({ format: 'uuid' }) requestId!: string;
}

export class AuditLogKpisResponseDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty({ type: AuditLogKpisDto }) data!: AuditLogKpisDto;
  @ApiProperty({ format: 'uuid' }) requestId!: string;
}

export class AuditLogActorsResponseDto {
  @ApiProperty({ example: true }) success!: boolean;
  @ApiProperty() data!: { actors: string[] };
  @ApiProperty({ format: 'uuid' }) requestId!: string;
}
