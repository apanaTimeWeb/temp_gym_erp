// RESPONSIBILITY: Thin CQRS-Lite command controller owning POST & DELETE /api/v1/trainer/trainer_schedule/leaves (Rules 9, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(TRAINER) -> Idempotency-Key -> CommandController -> Orchestrator -> ApiSuccess.

import { Body, Controller, Delete, Headers, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { TrainerLeaveRequestResponseDto } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-dto/trainer-operations-leave-requests-response.dto';
import { CreateTrainerLeaveRequestDto } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-dto/trainer-operations-leave-requests-write.dto';
import { TrainerLeaveUnauthenticatedException } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-exceptions/trainer-operations-leave-requests.exceptions';
import { TrainerLeaveOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-services/trainer-operations-leave-requests-orchestrator.service';

import type {
  TrainerLeaveCommandEnvelope,
  TrainerLeaveRequestWire,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-types/trainer-operations-leave-requests.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller matching FE leave submit & withdraw contracts with Rule 103 durable idempotency. */
@ApiTags('Trainer — Operations Leave Requests')
@ApiBearerAuth('jwt')
@Roles(UserRole.TRAINER)
@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
@Controller('trainer/trainer_schedule/leaves')
export class TrainerLeaveCommandController {
  constructor(private readonly orchestrator: TrainerLeaveOrchestratorService) {}

  @Idempotent()
  @HttpCode(HttpStatus.CREATED)
  @Post()
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true })
  @ApiOperation({ summary: 'Submit a new trainer leave request' })
  @ApiResponse({ status: HttpStatus.CREATED, type: TrainerLeaveRequestResponseDto })
  async createLeaveRequest(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: CreateTrainerLeaveRequestDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TrainerLeaveCommandEnvelope<TrainerLeaveRequestWire>> {
    if (!actor) throw new TrainerLeaveUnauthenticatedException();
    const result = await this.orchestrator.createLeaveRequest(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @HttpCode(HttpStatus.OK)
  @Delete(':id')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true })
  @ApiOperation({ summary: 'Soft-withdraw a pending trainer leave request' })
  @ApiResponse({ status: HttpStatus.OK })
  async withdrawLeaveRequest(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TrainerLeaveCommandEnvelope<null>> {
    if (!actor) throw new TrainerLeaveUnauthenticatedException();
    const result = await this.orchestrator.withdrawLeaveRequest(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
