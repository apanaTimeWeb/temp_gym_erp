// RESPONSIBILITY: Thin command HTTP controller for maintenance create, update, resolve, and soft-delete mutations (Rules 9, 12, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> CommandController -> Orchestrator -> ApiSuccess<T> (idempotent, audited, outbox).

import { Body, Controller, Delete, Headers, HttpStatus, Param, Patch, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  MaintenanceDeleteResponseDto,
  MaintenanceTicketResponseDto,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-dto/manager-maintenance-requests-response.dto';
import {
  CreateMaintenanceTicketDto,
  UpdateMaintenanceTicketDto,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-dto/manager-maintenance-requests-write.dto';
import { MaintenanceUnauthenticatedException } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-exceptions/manager-maintenance-requests.exceptions';
import { ManagerMaintenanceRequestsOrchestratorService } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-services/manager-maintenance-requests-orchestrator.service';

import type {
  MaintenanceDeleteResultWire,
  MaintenanceTicketWire,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-types/manager-maintenance-requests.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing UUIDv4 Idempotency-Key across all 4 maintenance mutations. */
@ApiTags('Manager — Maintenance Requests')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/maintenance')
export class ManagerMaintenanceRequestsCommandController {
  constructor(private readonly orchestrator: ManagerMaintenanceRequestsOrchestratorService) {}

  /** Logs a new maintenance issue ticket in the authenticated manager's branch. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post()
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Log a new equipment/facility maintenance request' })
  @ApiResponse({ status: HttpStatus.CREATED, type: MaintenanceTicketResponseDto })
  async createMaintenanceRequest(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: CreateMaintenanceTicketDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: MaintenanceTicketWire; requestId: string }> {
    if (!actor) throw new MaintenanceUnauthenticatedException();
    const result = await this.orchestrator.createMaintenanceRequest(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Atomically marks an OPEN/IN_PROGRESS maintenance ticket as RESOLVED. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post(':id/resolve')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Maintenance ticket UUID to mark as resolved.' })
  @ApiOperation({ summary: 'Resolve a maintenance ticket atomically' })
  @ApiResponse({ status: HttpStatus.OK, type: MaintenanceTicketResponseDto })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Ticket is already resolved, completed, or cancelled.' })
  async resolveMaintenanceRequest(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: MaintenanceTicketWire; requestId: string }> {
    if (!actor) throw new MaintenanceUnauthenticatedException();
    const result = await this.orchestrator.resolveMaintenanceRequest(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Partially updates an active maintenance ticket (e.g. OPEN -> IN_PROGRESS, vendor, cost). */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Maintenance ticket UUID to update.' })
  @ApiOperation({ summary: 'Update an active maintenance ticket' })
  @ApiResponse({ status: HttpStatus.OK, type: MaintenanceTicketResponseDto })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Ticket is closed or transition is invalid.' })
  async updateMaintenanceRequest(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateMaintenanceTicketDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: MaintenanceTicketWire; requestId: string }> {
    if (!actor) throw new MaintenanceUnauthenticatedException();
    const result = await this.orchestrator.updateMaintenanceRequest(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Soft-deletes a maintenance ticket strictly scoped to caller branch. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Delete(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Maintenance ticket UUID to soft-delete.' })
  @ApiOperation({ summary: 'Soft-delete a maintenance ticket' })
  @ApiResponse({ status: HttpStatus.OK, type: MaintenanceDeleteResponseDto })
  async deleteMaintenanceRequest(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: MaintenanceDeleteResultWire; requestId: string }> {
    if (!actor) throw new MaintenanceUnauthenticatedException();
    const result = await this.orchestrator.deleteMaintenanceRequest(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
