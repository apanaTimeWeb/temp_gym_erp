// RESPONSIBILITY: Thin CQRS query controller exposing 6 authenticated Member Portal GET endpoints with ?format=rag support (Rules 12, 116, 117).
// FLOW: HTTP GET -> @Roles(MEMBER) -> RateLimitTier -> QueryService -> ApiSuccess<T> or RAG markdown.

import { Controller, Get, HttpStatus } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { MemberAccountOverviewAuthRequiredException } from '@/backend-member/member-modules/member-account/account-overview/account-overview-exceptions/member-account-overview.exceptions';
import {
  mapMemberAttendanceToRag,
  mapMemberBookingsToRag,
  mapMemberDashboardToRag,
  mapMemberMembershipsToRag,
  mapMemberPaymentsToRag,
  mapMemberProfileToRag,
} from '@/backend-member/member-modules/member-account/account-overview/account-overview-mappers/member-account-overview-rag.mapper';
import { MemberAccountOverviewQueryService } from '@/backend-member/member-modules/member-account/account-overview/account-overview-services/member-account-overview-query.service';

import type {
  MemberAttendanceItemPayload,
  MemberBookingsPayload,
  MemberDashboardPayload,
  MemberPaymentItemPayload,
  MemberProfilePayload,
  MemberSubscriptionPayload,
} from '@/backend-member/member-modules/member-account/account-overview/account-overview-types/member-account-overview.types';
import type { ApiSuccess } from '@/core/types/api-response.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

function requireUserId(actor: AuthenticatedActor | undefined): string {
  if (!actor?.userId) throw new MemberAccountOverviewAuthRequiredException();
  return actor.userId;
}

/** Query controller preserving exact /api/v1/member/* GET routes. */
@ApiTags('Member Portal')
@ApiBearerAuth('jwt')
@Roles(UserRole.MEMBER)
@Controller('member')
export class MemberAccountOverviewQueryController {
  constructor(private readonly queryService: MemberAccountOverviewQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapMemberDashboardToRag)
  @Get('dashboard')
  @ApiOperation({ summary: 'Get authenticated member dashboard KPIs & active subscription' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Dashboard loaded.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Linked member profile not found.' })
  async dashboard(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<ApiSuccess<MemberDashboardPayload>> {
    return this.queryService.getDashboard(requireUserId(actor));
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapMemberMembershipsToRag)
  @Get('membership')
  @ApiOperation({ summary: 'Get authenticated member subscription history' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Memberships loaded.' })
  async membership(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<ApiSuccess<ReadonlyArray<MemberSubscriptionPayload>>> {
    return this.queryService.getMemberships(requireUserId(actor));
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapMemberAttendanceToRag)
  @Get('attendance')
  @ApiOperation({ summary: 'Get authenticated member check-in history' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Attendance loaded.' })
  async attendance(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<ApiSuccess<ReadonlyArray<MemberAttendanceItemPayload>>> {
    return this.queryService.getAttendance(requireUserId(actor));
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapMemberBookingsToRag)
  @Get('bookings')
  @ApiOperation({ summary: 'Get assigned coaching sessions, PT packages, diet & workout plans' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Bookings and plans loaded.' })
  async bookings(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<ApiSuccess<MemberBookingsPayload>> {
    return this.queryService.getBookingsAndPlans(requireUserId(actor));
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapMemberPaymentsToRag)
  @Get('payments')
  @ApiOperation({ summary: 'Get authenticated member payment history' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Payments loaded.' })
  async payments(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<ApiSuccess<ReadonlyArray<MemberPaymentItemPayload>>> {
    return this.queryService.getPayments(requireUserId(actor));
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse(mapMemberProfileToRag)
  @Get('profile')
  @ApiOperation({ summary: 'Get authenticated member profile' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Profile loaded.' })
  async profile(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<ApiSuccess<MemberProfilePayload>> {
    return this.queryService.getProfile(requireUserId(actor));
  }
}
