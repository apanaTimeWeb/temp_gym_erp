// RESPONSIBILITY: Thin CQRS command controller exposing self-service QR check-in and profile update under /api/v1/member/* (Rules 12, 116).
// FLOW: HTTP POST/PATCH -> @Roles(MEMBER) -> RateLimitTier -> CommandService -> ApiSuccess<T>.

import { Body, Controller, HttpCode, HttpStatus, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  MemberQrCheckInDto,
  UpdateMemberSelfProfileDto,
} from '@/backend-member/member-modules/member-account/account-overview/account-overview-dto/member-account-overview.dto';
import { MemberAccountOverviewAuthRequiredException } from '@/backend-member/member-modules/member-account/account-overview/account-overview-exceptions/member-account-overview.exceptions';
import { MemberAccountOverviewCommandService } from '@/backend-member/member-modules/member-account/account-overview/account-overview-services/member-account-overview-command.service';

import type {
  MemberProfilePayload,
  MemberQrCheckInPayload,
} from '@/backend-member/member-modules/member-account/account-overview/account-overview-types/member-account-overview.types';
import type { ApiSuccess } from '@/core/types/api-response.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

function requireUserId(actor: AuthenticatedActor | undefined): string {
  if (!actor?.userId) throw new MemberAccountOverviewAuthRequiredException();
  return actor.userId;
}

/** Command controller preserving exact /api/v1/member/* write routes. */
@ApiTags('Member Portal')
@ApiBearerAuth('jwt')
@Roles(UserRole.MEMBER)
@Controller('member')
export class MemberAccountOverviewCommandController {
  constructor(private readonly commandService: MemberAccountOverviewCommandService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @HttpCode(HttpStatus.OK)
  @Post('attendance/qr-checkin')
  @ApiOperation({ summary: 'Perform idempotent daily self-service QR check-in' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Check-in processed idempotently.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Linked member profile not found.' })
  async qrCheckIn(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() _dto: MemberQrCheckInDto,
  ): Promise<ApiSuccess<MemberQrCheckInPayload>> {
    return this.commandService.qrCheckIn(requireUserId(actor));
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch('profile')
  @ApiOperation({ summary: 'Update safe self-service member profile fields' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Profile updated.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid profile field.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Linked member profile not found.' })
  async updateProfile(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: UpdateMemberSelfProfileDto,
  ): Promise<ApiSuccess<MemberProfilePayload>> {
    return this.commandService.updateProfile(requireUserId(actor), dto);
  }
}
