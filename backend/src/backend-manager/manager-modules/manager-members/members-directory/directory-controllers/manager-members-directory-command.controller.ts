// RESPONSIBILITY: Thin command HTTP controller owning all 7 idempotent mutations under /api/v1/manager/members (Rules 9, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> @Idempotent() -> CommandController -> Orchestrator -> ApiSuccess + X-Cache.

import { Body, Controller, Delete, Headers, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  AssignDietPlanDto,
  AssignWorkoutPlanDto,
  CreateMemberPaymentDto,
  RenewMemberDto,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-dto/manager-members-directory-actions.dto';
import {
  CreateManagerMemberDto,
  UpdateManagerMemberDto,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-dto/manager-members-directory-create.dto';
import { UploadMemberPhotoDto } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-dto/manager-members-directory-photo.dto';
import { MembersDirectoryUnauthenticatedException } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-exceptions/manager-members-directory.exceptions';
import { ManagerMembersDirectoryOrchestratorService } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-services/manager-members-directory-orchestrator.service';
import { ManagerMembersDirectoryPhotoService } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-services/manager-members-directory-photo.service';

import type {
  MemberCommandResult,
  MemberWireData,
  PaymentSnapshotWire,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-types/manager-members-directory.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

function applyReplay<T>(res: Response, result: MemberCommandResult<T>): MemberCommandResult<T>['body'] {
  res.status(result.statusCode);
  if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
  return result.body;
}

/** Write controller enforcing UUIDv4 Idempotency-Key across all 7 member lifecycle mutations. */
@ApiTags('Manager — Members Directory')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/members')
export class ManagerMembersDirectoryCommandController {
  constructor(
    private readonly orchestrator: ManagerMembersDirectoryOrchestratorService,
    private readonly photoService: ManagerMembersDirectoryPhotoService,
  ) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post(':id/photo')
  @ApiOperation({ summary: 'Upload and persist verified member face photo (JPEG/PNG/WEBP, max 2 MB)' })
  async uploadPhoto(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UploadMemberPhotoDto,
  ): Promise<{ success: true; message: string; data: { photoUrl: string; sizeBytes: number; mimeType: string }; requestId: string }> {
    if (!actor) throw new MembersDirectoryUnauthenticatedException();
    const { requestId, ...data } = await this.photoService.uploadMemberPhoto(id, dto.dataBase64, dto.mimeType);
    return { success: true, message: 'Member photo uploaded successfully.', data, requestId };
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.CREATED)
  @Post()
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Create member with optional initial subscription & payment' })
  async createMember(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: CreateManagerMemberDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MemberCommandResult<MemberWireData>['body']> {
    if (!actor) throw new MembersDirectoryUnauthenticatedException();
    return applyReplay(res, await this.orchestrator.createMember(actor, dto, key ?? altKey));
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Patch(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Update member profile or lifecycle status' })
  async updateMember(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateManagerMemberDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MemberCommandResult<MemberWireData>['body']> {
    if (!actor) throw new MembersDirectoryUnauthenticatedException();
    return applyReplay(res, await this.orchestrator.updateMember(actor, id, dto, key ?? altKey));
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Delete(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Soft-delete branch member' })
  async deleteMember(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MemberCommandResult<{ id: string }>['body']> {
    if (!actor) throw new MembersDirectoryUnauthenticatedException();
    return applyReplay(res, await this.orchestrator.deleteMember(actor, id, key ?? altKey));
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post(':id/renew')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Renew or upgrade membership carrying forward prior dues' })
  async renewMember(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: RenewMemberDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MemberCommandResult<MemberWireData>['body']> {
    if (!actor) throw new MembersDirectoryUnauthenticatedException();
    return applyReplay(res, await this.orchestrator.renewMember(actor, id, dto, key ?? altKey));
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.CREATED)
  @Post(':id/payments')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Record member payment and update cached balance' })
  async createPayment(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CreateMemberPaymentDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MemberCommandResult<PaymentSnapshotWire>['body']> {
    if (!actor) throw new MembersDirectoryUnauthenticatedException();
    return applyReplay(res, await this.orchestrator.recordPayment(actor, id, dto, key ?? altKey));
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post(':id/diet-plans')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Assign diet plan to member' })
  async assignDiet(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: AssignDietPlanDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MemberCommandResult<{ success: boolean }>['body']> {
    if (!actor) throw new MembersDirectoryUnauthenticatedException();
    return applyReplay(res, await this.orchestrator.assignDietPlan(actor, id, dto, key ?? altKey));
  }

  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post(':id/workouts')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Assign workout plan to member' })
  async assignWorkout(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: AssignWorkoutPlanDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<MemberCommandResult<{ success: boolean }>['body']> {
    if (!actor) throw new MembersDirectoryUnauthenticatedException();
    return applyReplay(res, await this.orchestrator.assignWorkoutPlan(actor, id, dto, key ?? altKey));
  }
}
