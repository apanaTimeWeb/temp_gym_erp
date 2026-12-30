// RESPONSIBILITY: Thin read-only controller for GET /api/v1/admin/audit-logs{,/kpis,/actors,/:id} (Gate 7 HttpStatus enum).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or text/markdown (?format=rag).

import { Controller, Get, Header, HttpStatus, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  AuditLogActorsResponseDto,
  AuditLogDetailResponseDto,
  AuditLogKpisResponseDto,
  AuditLogListResponseDto,
} from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-dto/admin-security-audit-logs-explorer-response.dto';
import { AuditLogsQueryDto } from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-dto/admin-security-audit-logs-explorer.dto';
import {
  AuditLogsInvalidIdException,
  AuditLogsUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-exceptions/admin-security-audit-logs-explorer.exceptions';
import { formatAuditLogsAsRag } from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-mappers/admin-security-audit-logs-explorer-rag.mapper';
import { AdminSecurityAuditLogsExplorerQueryService } from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-services/admin-security-audit-logs-explorer-query.service';

import type {
  AuditLogActorsResult,
  AuditLogDetailResult,
  AuditLogKpisResult,
  AuditLogsListResult,
} from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-types/admin-security-audit-logs-explorer.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Query controller owning strictly `GET /api/v1/admin/audit-logs{,/kpis,/actors,/:id}` (static routes before `:id`). */
@ApiTags('Admin — Security Audit Logs Explorer')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/audit-logs')
export class AdminSecurityAuditLogsExplorerQueryController {
  constructor(private readonly queryService: AdminSecurityAuditLogsExplorerQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<AuditLogsListResult | string>((payload) =>
    typeof payload === 'string'
      ? payload
      : formatAuditLogsAsRag(payload.data, payload.meta),
  )
  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch paginated gym-scoped audit logs (supports ?format=rag)' })
  @ApiResponse({ status: HttpStatus.OK, type: AuditLogListResponseDto })
  async fetchAuditLogs(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: AuditLogsQueryDto,
  ): Promise<AuditLogsListResult | string> {
    if (!actor) throw new AuditLogsUnauthenticatedException();
    return this.queryService.fetchAuditLogs(query);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('kpis')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch gym-scoped audit log KPIs' })
  @ApiResponse({ status: HttpStatus.OK, type: AuditLogKpisResponseDto })
  async fetchAuditKpis(@CurrentUser() actor: AuthenticatedActor | undefined): Promise<AuditLogKpisResult> {
    if (!actor) throw new AuditLogsUnauthenticatedException();
    return this.queryService.fetchAuditKpis();
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('actors')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch distinct actor IDs present in this gym audit trail' })
  @ApiResponse({ status: HttpStatus.OK, type: AuditLogActorsResponseDto })
  async fetchActors(@CurrentUser() actor: AuthenticatedActor | undefined): Promise<AuditLogActorsResult> {
    if (!actor) throw new AuditLogsUnauthenticatedException();
    return this.queryService.fetchActors();
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get(':id')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Fetch secret-redacted audit log detail by UUIDv4' })
  @ApiResponse({ status: HttpStatus.OK, type: AuditLogDetailResponseDto })
  async fetchAuditLogById(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', new ParseUUIDPipe({ version: '4', exceptionFactory: () => new AuditLogsInvalidIdException() })) id: string,
  ): Promise<AuditLogDetailResult> {
    if (!actor) throw new AuditLogsUnauthenticatedException();
    return this.queryService.fetchAuditLogById(id);
  }
}
