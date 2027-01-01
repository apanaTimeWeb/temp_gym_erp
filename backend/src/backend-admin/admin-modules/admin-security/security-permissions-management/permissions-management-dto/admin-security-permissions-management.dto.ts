// RESPONSIBILITY: Strict class-validator request DTOs and OpenAPI response schemas for permissions-management.
// FLOW: Controllers -> ValidationPipe(whitelist, forbidNonWhitelisted) -> QueryService / Orchestrator.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsBoolean, IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';

import {
  PERMISSIONS_CATALOG_KEYS,
  PERMISSIONS_MUTABLE_ROLES,
  type PermissionCatalogKey,
  type PermissionsMutableRoleCode,
} from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-constants/admin-security-permissions-management.constants';

import type {
  RolePermissionsWire,
  StaffOverrideWire,
} from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-types/admin-security-permissions-management.types';

/** Query DTO supporting universal `?format=rag` projection on GET handlers (Rule 117). */
export class AdminPermissionsQueryDto {
  @ApiPropertyOptional({ enum: ['json', 'rag'] })
  @IsOptional()
  @IsIn(['json', 'rag'])
  format?: 'json' | 'rag';
}

/** Strict write payload DTO for PATCH /api/v1/admin/permissions/:staffId (19-key allowlist). */
export class UpdateStaffPermissionDto {
  @ApiProperty({ enum: PERMISSIONS_CATALOG_KEYS })
  @IsString()
  @IsNotEmpty()
  @IsIn(PERMISSIONS_CATALOG_KEYS, { message: 'Permission is not part of the supported catalog.' })
  permission!: PermissionCatalogKey;

  @ApiProperty({ type: Boolean })
  @IsBoolean()
  enabled!: boolean;
}

/** Swagger schema for role-default matrix rows returned by GET /api/v1/admin/permissions. */
export class RolePermissionsResponseDto implements RolePermissionsWire {
  @ApiProperty({ enum: PERMISSIONS_MUTABLE_ROLES })
  role!: PermissionsMutableRoleCode;

  @ApiProperty({ type: Object })
  permissions!: Record<string, boolean>;
}

/** Swagger schema for per-staff override rows returned by GET overrides and PATCH :staffId. */
export class StaffOverrideResponseDto implements StaffOverrideWire {
  @ApiProperty()
  staffId!: string;

  @ApiProperty()
  staffName!: string;

  @ApiProperty({ enum: PERMISSIONS_MUTABLE_ROLES })
  role!: PermissionsMutableRoleCode;

  @ApiProperty({ type: Object })
  overrides!: Record<string, boolean>;
}
