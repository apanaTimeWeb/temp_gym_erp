// RESPONSIBILITY: Thin command HTTP controller for PT assignment creation and session completion (Rules 9, 12, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> CommandController -> Orchestrator -> ApiSuccess<T> (idempotent, audited, outbox).

import { Body, Controller, Headers, HttpStatus, Param, Patch, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { PtAssignmentResponseDto } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-dto/manager-pt-assignments-response.dto';
import { CreatePtAssignmentDto } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-dto/manager-pt-assignments.dto';
import { PtUnauthenticatedException } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-exceptions/manager-pt-assignments.exceptions';
import { ManagerPtAssignmentsOrchestratorService } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-services/manager-pt-assignments-orchestrator.service';

import type { PtAssignmentWire } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-types/manager-pt-assignments.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing UUIDv4 Idempotency-Key across PT assignment mutations. */
@ApiTags('Manager — Personal Training Assignments')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/pt')
export class ManagerPtAssignmentsCommandController {
  constructor(private readonly orchestrator: ManagerPtAssignmentsOrchestratorService) {}

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post('assignments')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Assign a PT package to a member and trainer' })
  @ApiResponse({ status: HttpStatus.CREATED, type: PtAssignmentResponseDto })
  async createAssignment(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: CreatePtAssignmentDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: PtAssignmentWire; requestId: string }> {
    if (!actor) throw new PtUnauthenticatedException();
    const result = await this.orchestrator.createAssignment(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch('assignments/:id/complete-session')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'PT assignment UUID.' })
  @ApiOperation({ summary: 'Mark one PT session complete atomically' })
  @ApiResponse({ status: HttpStatus.OK, type: PtAssignmentResponseDto })
  async completeSession(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: PtAssignmentWire; requestId: string }> {
    if (!actor) throw new PtUnauthenticatedException();
    const result = await this.orchestrator.completeSession(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
