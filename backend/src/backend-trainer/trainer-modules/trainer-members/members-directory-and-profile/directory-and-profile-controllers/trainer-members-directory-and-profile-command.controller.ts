// RESPONSIBILITY: Thin CQRS-Lite command controller owning broadcast, member update, and member note mutations (Rules 9, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(TRAINER) -> Idempotency-Key -> CommandController -> Orchestrator -> ApiSuccess + X-Cache: IDEMPOTENCY_HIT.

import {
  Body,
  Controller,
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

import {
  TrainerBroadcastSendResponseDto,
  TrainerMemberResponseDto,
} from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-dto/trainer-members-directory-and-profile-response.dto';
import {
  CreateTrainerMemberNoteDto,
  SendTrainerBroadcastDto,
  UpdateTrainerMemberDto,
} from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-dto/trainer-members-directory-and-profile-write.dto';
import { TrainerMembersUnauthenticatedException } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-exceptions/trainer-members-directory-and-profile.exceptions';
import { TrainerMembersOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-services/trainer-members-directory-and-profile-orchestrator.service';

import type {
  TrainerBroadcastSendResultWireData,
  TrainerMembersCommandEnvelope,
  TrainerMemberWireData,
} from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-types/trainer-members-directory-and-profile.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller matching FE url_config paths verbatim (static broadcast placed before :id). */
@ApiTags('Trainer — Members Directory & Profile')
@ApiBearerAuth('jwt')
@Roles(UserRole.TRAINER)
@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
@Controller('trainer/trainer_members')
export class TrainerMembersCommandController {
  constructor(private readonly orchestrator: TrainerMembersOrchestratorService) {}

  @Idempotent()
  @HttpCode(HttpStatus.OK)
  @Post('broadcast')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Queue a broadcast message for trainer assigned members' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerBroadcastSendResponseDto })
  async sendBroadcast(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: SendTrainerBroadcastDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TrainerMembersCommandEnvelope<TrainerBroadcastSendResultWireData>> {
    if (!actor) throw new TrainerMembersUnauthenticatedException();
    const result = await this.orchestrator.sendBroadcast(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @HttpCode(HttpStatus.OK)
  @Post(':id/notes')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Add a trainer observation note on an assigned member' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerMemberResponseDto })
  async addMemberNote(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateTrainerMemberNoteDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TrainerMembersCommandEnvelope<TrainerMemberWireData>> {
    if (!actor) throw new TrainerMembersUnauthenticatedException();
    const result = await this.orchestrator.addMemberNote(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  @Idempotent()
  @HttpCode(HttpStatus.OK)
  @Patch(':id')
  @ApiHeader({ name: HTTP_HEADERS.IDEMPOTENCY_KEY, required: true, description: 'RFC-4122 UUIDv4 key' })
  @ApiOperation({ summary: 'Update trainer-permitted fields or plan assignments on an assigned member' })
  @ApiResponse({ status: HttpStatus.OK, type: TrainerMemberResponseDto })
  async updateMember(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTrainerMemberDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<TrainerMembersCommandEnvelope<TrainerMemberWireData>> {
    if (!actor) throw new TrainerMembersUnauthenticatedException();
    const result = await this.orchestrator.updateMember(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
