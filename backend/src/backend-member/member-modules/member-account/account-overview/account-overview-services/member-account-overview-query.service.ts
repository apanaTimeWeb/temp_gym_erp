// RESPONSIBILITY: CQRS query service owning all 6 authenticated Member Portal reads scoped strictly to actor.userId inside JWT gymId.
// FLOW: MemberAccountOverviewQueryController -> QueryService -> ReadRepository -> Mapper -> ApiSuccess<T>.

import { Injectable } from '@nestjs/common';

import { formatDateInTimezone } from '@/core/utils/date-timezone.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { MEMBER_ACCOUNT_OVERVIEW_MESSAGES } from '@/backend-member/member-modules/member-account/account-overview/account-overview-constants/member-account-overview.constants';
import { resolveMemberTimezone } from '@/backend-member/member-modules/member-account/account-overview/account-overview-domain/member-account-overview.domain';
import { MemberAccountOverviewProfileNotFoundException } from '@/backend-member/member-modules/member-account/account-overview/account-overview-exceptions/member-account-overview.exceptions';
import { MemberAccountOverviewMapper } from '@/backend-member/member-modules/member-account/account-overview/account-overview-mappers/member-account-overview.mapper';
import { MemberAccountOverviewReadRepository } from '@/backend-member/member-modules/member-account/account-overview/account-overview-repositories/member-account-overview-read.repository';

import type {
  MemberAttendanceItemPayload,
  MemberBookingsPayload,
  MemberDashboardPayload,
  MemberIdentityRow,
  MemberPaymentItemPayload,
  MemberProfilePayload,
  MemberSubscriptionPayload,
} from '@/backend-member/member-modules/member-account/account-overview/account-overview-types/member-account-overview.types';
import type { ApiSuccess } from '@/core/types/api-response.types';
import type { DataSource } from 'typeorm';

/** Read service for self-service Member Portal endpoints (Rule 75 compliant). */
@Injectable()
export class MemberAccountOverviewQueryService {
  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly readRepo: MemberAccountOverviewReadRepository,
  ) {}

  private async resolveContext(userId: string): Promise<{
    ds: DataSource;
    gymId: string;
    requestId: string;
    member: MemberIdentityRow;
    tz: string;
  }> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const member = await this.readRepo.findMemberByUserId(ds, gymId, userId);
    if (!member) {
      throw new MemberAccountOverviewProfileNotFoundException();
    }
    return { ds, gymId, requestId, member, tz: resolveMemberTimezone(member.branch_timezone) };
  }

  async getDashboard(userId: string): Promise<ApiSuccess<MemberDashboardPayload>> {
    const { ds, gymId, requestId, member, tz } = await this.resolveContext(userId);
    const today = formatDateInTimezone(new Date(), tz);
    const monthStart = `${today.slice(0, 7)}-01`;
    const slices = await this.readRepo.findDashboardSlices(ds, gymId, member.id, userId, monthStart);

    return {
      success: true,
      message: MEMBER_ACCOUNT_OVERVIEW_MESSAGES.DASHBOARD_LOADED,
      data: {
        member: {
          id: member.id,
          memberCode: member.member_code,
          fullName: member.full_name,
          email: member.email,
          phone: member.phone,
          status: member.status,
          branchName: member.branch_name,
          photoUrl: member.photo_url,
          currency: member.currency,
        },
        activeSubscription: slices.activeSub
          ? MemberAccountOverviewMapper.toSubscription(slices.activeSub, member.currency, false)
          : null,
        visitsThisMonth: slices.visitsThisMonth,
        totalPaidMinor: Number(member.cached_paid_minor ?? 0),
        totalDueMinor: Number(member.cached_due_minor ?? 0),
        unreadNotifications: slices.unreadNotifications,
      },
      requestId,
    };
  }

  async getMemberships(
    userId: string,
  ): Promise<ApiSuccess<ReadonlyArray<MemberSubscriptionPayload>>> {
    const { ds, gymId, requestId, member } = await this.resolveContext(userId);
    const rows = await this.readRepo.findMemberships(ds, gymId, member.id);
    return {
      success: true,
      message: MEMBER_ACCOUNT_OVERVIEW_MESSAGES.MEMBERSHIPS_LOADED,
      data: rows.map((r) => MemberAccountOverviewMapper.toSubscription(r, member.currency, true)),
      requestId,
    };
  }

  async getAttendance(
    userId: string,
  ): Promise<ApiSuccess<ReadonlyArray<MemberAttendanceItemPayload>>> {
    const { ds, gymId, requestId, member } = await this.resolveContext(userId);
    const rows = await this.readRepo.findAttendance(ds, gymId, member.id);
    return {
      success: true,
      message: MEMBER_ACCOUNT_OVERVIEW_MESSAGES.ATTENDANCE_LOADED,
      data: rows.map((r) => MemberAccountOverviewMapper.toAttendanceItem(r)),
      requestId,
    };
  }

  async getBookingsAndPlans(userId: string): Promise<ApiSuccess<MemberBookingsPayload>> {
    const { ds, gymId, requestId, member } = await this.resolveContext(userId);
    const slices = await this.readRepo.findBookingsSlices(ds, gymId, member.id);
    return {
      success: true,
      message: MEMBER_ACCOUNT_OVERVIEW_MESSAGES.BOOKINGS_LOADED,
      data: MemberAccountOverviewMapper.toBookings(slices),
      requestId,
    };
  }

  async getPayments(userId: string): Promise<ApiSuccess<ReadonlyArray<MemberPaymentItemPayload>>> {
    const { ds, gymId, requestId, member } = await this.resolveContext(userId);
    const rows = await this.readRepo.findPayments(ds, gymId, member.id);
    return {
      success: true,
      message: MEMBER_ACCOUNT_OVERVIEW_MESSAGES.PAYMENTS_LOADED,
      data: rows.map((r) => MemberAccountOverviewMapper.toPaymentItem(r, member.currency)),
      requestId,
    };
  }

  async getProfile(userId: string): Promise<ApiSuccess<MemberProfilePayload>> {
    const { requestId, member } = await this.resolveContext(userId);
    return {
      success: true,
      message: MEMBER_ACCOUNT_OVERVIEW_MESSAGES.PROFILE_LOADED,
      data: MemberAccountOverviewMapper.toProfile(member),
      requestId,
    };
  }
}
