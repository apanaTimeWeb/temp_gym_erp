// RESPONSIBILITY: Thin CQRS-Lite query controller owning GET /sessions, /trainer_sessions/members, and /trainer_sessions/booking-requests (Rules 9, 44, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(TRAINER) -> QueryController -> QueryService -> ApiSuccess / RAG Markdown.

import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { TrainerSessionsListQueryDto } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-dto/trainer-coaching-sessions-query.dto';
import {
  TrainerSessionMemberResponseDto,
  TrainerSessionResponseDto,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-dto/trainer-coaching-sessions-response.dto';
import { TrainerSessionUnauthenticatedException } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-exceptions/trainer-coaching-sessions.exceptions';
import {
  mapBookingRequestsToRag,
  mapSessionMembersToRag,
  mapSessionsListToRag,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-mappers/trainer-coaching-sessions-rag.mapper';
import { TrainerSessionQueryService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-services/trainer-coaching-sessions-query.service';

import type {
  TrainerBookingRequestWireData,
  TrainerSessionMemberWireData,
  TrainerSessionSimpleResult,
  TrainerSessionWireData,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-types/trainer-coaching-sessions.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only controller preserving exact mixed FE route prefixes (/trainer/sessions & /trainer/trainer_sessions/*). */
@ApiTags('Trainer — Coaching Sessions')
@ApiBearerAuth('jwt')
@Roles(UserRole.TRAINER)
@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
@Controller('trainer')
export class TrainerSessionQueryController {
  constructor(private readonly queryService: TrainerSessionQueryService) {}

  @RagResponse<TrainerSessionWireData[]>(mapSessionsListToRag)
  @Get('sessions')
  @ApiOperation({ summary: 'List trainer coaching sessions' })
  @ApiResponse({ status: HttpStatus.OK, type: [TrainerSessionResponseDto] })
  async listSessions(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: TrainerSessionsListQueryDto,
  ): Promise<TrainerSessionSimpleResult<TrainerSessionWireData[]>> {
    if (!actor) throw new TrainerSessionUnauthenticatedException();
    return this.queryService.listSessions(actor, query);
  }

  @RagResponse<TrainerSessionMemberWireData[]>(mapSessionMembersToRag)
  @Get('trainer_sessions/members')
  @ApiOperation({ summary: 'List PT-assigned members with remaining session balance' })
  @ApiResponse({ status: HttpStatus.OK, type: [TrainerSessionMemberResponseDto] })
  async listMembers(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<TrainerSessionSimpleResult<TrainerSessionMemberWireData[]>> {
    if (!actor) throw new TrainerSessionUnauthenticatedException();
    return this.queryService.listMembers(actor);
  }

  @RagResponse<TrainerBookingRequestWireData[]>(mapBookingRequestsToRag)
  @Get('trainer_sessions/booking-requests')
  @ApiOperation({ summary: 'List pending client booking requests (returns [] until table exists)' })
  @ApiResponse({ status: HttpStatus.OK })
  async listBookingRequests(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<TrainerSessionSimpleResult<TrainerBookingRequestWireData[]>> {
    if (!actor) throw new TrainerSessionUnauthenticatedException();
    return this.queryService.listBookingRequests(actor);
  }
}
