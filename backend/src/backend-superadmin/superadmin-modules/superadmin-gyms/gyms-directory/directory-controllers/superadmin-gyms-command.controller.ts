// RESPONSIBILITY: Exposes CQRS write endpoints for /api/v1/superadmin/gyms (Rules 12, 39, 44, 48, 81, 83, 103, 113).
// FLOW: HTTP POST/PATCH/DELETE -> RolesGuard(SUPERADMIN) -> Orchestrator -> ApiSuccess.

import {
  Body,
  Controller,
  Delete,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Res,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { SuperadminGymCreateDto } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-dto/superadmin-gym-create.dto';
import { SuperadminGymEmailOwnerDto } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-dto/superadmin-gym-email-owner.dto';
import {
  SuperadminGymProvisionDto,
  SuperadminGymStatusDto,
  SuperadminGymUpdateDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-dto/superadmin-gym-mutations.dto';
import { SuperadminGymUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-exceptions/superadmin-gyms-directory.exceptions';
import { SuperadminGymsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-services/superadmin-gyms-orchestrator.service';

import type { SuperadminGymWireRecord } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-types/superadmin-gyms-directory.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Command controller managing gym creation, updates, status axes, email queueing, provisioning, soft-delete, and stub impersonate. */
@ApiTags('Superadmin — Gyms Directory')
@ApiBearerAuth('jwt')
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/gyms')
export class SuperadminGymsCommandController {
  constructor(private readonly orchestrator: SuperadminGymsOrchestratorService) {}

  /** Registers a new tenant gym idempotently with encrypted PII and lifecycle trail. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post()
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Create a new gym tenant record' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Gym tenant created.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate slug or DB name.' })
  async createGym(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: SuperadminGymCreateDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) idempotencyKey: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altIdempotencyKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: SuperadminGymWireRecord; requestId: string }> {
    if (!actor) throw new SuperadminGymUnauthenticatedException();
    const result = await this.orchestrator.createGym(dto, idempotencyKey ?? altIdempotencyKey);
    res.status(result.statusCode);
    if (result.replayed) {
      res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    }
    return result.body;
  }

  /** Transitions a gym tenant database provisioning state per Rule 39 state machine. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post('provision')
  @ApiOperation({ summary: 'Transition gym tenant DB provisioning lifecycle state (Rule 39)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Provisioning state transitioned.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Invalid transition.' })
  async provisionGym(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: SuperadminGymProvisionDto,
  ): Promise<SuperadminGymWireRecord> {
    if (!actor) throw new SuperadminGymUnauthenticatedException();
    return this.orchestrator.transitionProvisioning(dto);
  }

  /** Queues an owner email request idempotently via outbox (Rule 113 — never fakes SMTP send). */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post(':gymId/email')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Queue direct email to gym owner via durable outbox' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Email request queued.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Gym not found.' })
  async emailGymOwner(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('gymId', ParseUUIDPipe) gymId: string,
    @Body() dto: SuperadminGymEmailOwnerDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) idempotencyKey: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altIdempotencyKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: Record<string, never>; requestId: string }> {
    if (!actor) throw new SuperadminGymUnauthenticatedException();
    const result = await this.orchestrator.emailGymOwner(
      gymId,
      dto,
      idempotencyKey ?? altIdempotencyKey,
    );
    res.status(result.statusCode);
    if (result.replayed) {
      res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    }
    return result.body;
  }

  /** Updates mutable gym metadata. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':gymId')
  @ApiOperation({ summary: 'Update gym tenant metadata' })
  async updateGym(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('gymId', ParseUUIDPipe) gymId: string,
    @Body() dto: SuperadminGymUpdateDto,
  ): Promise<SuperadminGymWireRecord> {
    if (!actor) throw new SuperadminGymUnauthenticatedException();
    return this.orchestrator.updateGym(gymId, dto);
  }

  /** Updates combined status OR explicit accessStatus/subscriptionState axes. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':gymId/status')
  @ApiOperation({ summary: 'Update gym access status or subscription state' })
  async updateStatus(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('gymId', ParseUUIDPipe) gymId: string,
    @Body() dto: SuperadminGymStatusDto,
  ): Promise<SuperadminGymWireRecord> {
    if (!actor) throw new SuperadminGymUnauthenticatedException();
    return this.orchestrator.updateStatus(gymId, dto);
  }

  /** Documented Rule 81 stub until ghost-login token minting & impersonation table are wired. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post(':gymId/impersonate')
  @ApiOperation({ summary: 'Request gym impersonation (documented Rule 81 stub)' })
  async impersonateStub(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('gymId', ParseUUIDPipe) gymId: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ gymId: string; status: string; stub: true }> {
    if (!actor) throw new SuperadminGymUnauthenticatedException();
    await this.orchestrator.getGymById(gymId);
    res.setHeader(HTTP_HEADERS.X_STUB_RESPONSE, 'true');
    return { gymId, status: 'IMPERSONATION_LEDGER_PENDING', stub: true };
  }

  /** Soft-deletes a gym tenant while retaining lifecycle audit history. */
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Delete(':gymId')
  @ApiOperation({ summary: 'Soft-delete a gym tenant' })
  async deleteGym(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('gymId', ParseUUIDPipe) gymId: string,
  ): Promise<Record<string, never>> {
    if (!actor) throw new SuperadminGymUnauthenticatedException();
    return this.orchestrator.deleteGym(gymId);
  }
}
