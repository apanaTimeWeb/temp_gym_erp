// RESPONSIBILITY: Exposes CQRS read endpoint GET /api/v1/auth/me with RAG projection (Rules 12, 48, 83, 116, 117).
// FLOW: JwtAuthGuard -> AuthSessionQueryController.getMe() -> AuthSessionOrchestratorService -> ApiSuccess<user>.

import { Controller, Get, HttpStatus, UnauthorizedException } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { CurrentUser } from '@/core/decorators/roles.decorator';

import { mapAuthSessionUserToRag } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-mappers/auth-session-status-refresh-and-restore.mapper';
import { AuthSessionContextService } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-services/auth-session-context.service';
import { AuthSessionOrchestratorService } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-services/auth-session-orchestrator.service';

import type { AuthSessionPublicUser } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-types/auth-session-status-refresh-and-restore.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Query controller serving authenticated user identity (matches frontend /auth/me 1:1). */
@ApiTags('Auth — Session')
@ApiBearerAuth('jwt')
@Controller('auth')
export class AuthSessionQueryController {
  constructor(
    private readonly orchestrator: AuthSessionOrchestratorService,
    private readonly contextService: AuthSessionContextService,
  ) {}

  /** Returns sanitized profile of the currently authenticated user (supports ?format=rag). */
  @Get('me')
  @RagResponse<AuthSessionPublicUser>(mapAuthSessionUserToRag)
  @ApiOperation({ summary: 'Get authenticated user profile' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Authenticated user profile returned.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid access token.' })
  async getMe(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<AuthSessionPublicUser> {
    if (!actor) {
      throw new UnauthorizedException({
        message: 'Authentication token is required.',
        error: ERROR_CATEGORIES.UNAUTHORIZED,
        errorCode: CORE_ERROR_CODES.AUTH_TOKEN_MISSING,
        statusCode: HttpStatus.UNAUTHORIZED,
      });
    }
    const profile = await this.orchestrator.getCurrentUser(actor.userId, actor);
    if (profile.isGhost) return profile;
    return this.contextService.enrichProfileContexts(profile, actor);
  }
}
