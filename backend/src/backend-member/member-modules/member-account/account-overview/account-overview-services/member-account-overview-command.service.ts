// RESPONSIBILITY: CQRS command service coordinating transactional QR check-in and self-profile updates via UnitOfWork (Rules 8A.1, 22, 30).
// FLOW: MemberAccountOverviewCommandController -> CommandService -> UnitOfWork -> Read/WriteRepo -> ApiSuccess<T>.

import { Injectable } from '@nestjs/common';

import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { formatDateInTimezone } from '@/core/utils/date-timezone.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';

import { MEMBER_ACCOUNT_OVERVIEW_MESSAGES } from '@/backend-member/member-modules/member-account/account-overview/account-overview-constants/member-account-overview.constants';
import { resolveMemberTimezone } from '@/backend-member/member-modules/member-account/account-overview/account-overview-domain/member-account-overview.domain';
import { MemberAccountOverviewProfileNotFoundException } from '@/backend-member/member-modules/member-account/account-overview/account-overview-exceptions/member-account-overview.exceptions';
import { MemberAccountOverviewMapper } from '@/backend-member/member-modules/member-account/account-overview/account-overview-mappers/member-account-overview.mapper';
import { MemberAccountOverviewReadRepository } from '@/backend-member/member-modules/member-account/account-overview/account-overview-repositories/member-account-overview-read.repository';
import { MemberAccountOverviewWriteRepository } from '@/backend-member/member-modules/member-account/account-overview/account-overview-repositories/member-account-overview-write.repository';

import type { UpdateMemberSelfProfileDto } from '@/backend-member/member-modules/member-account/account-overview/account-overview-dto/member-account-overview.dto';
import type {
  MemberProfilePayload,
  MemberQrCheckInPayload,
} from '@/backend-member/member-modules/member-account/account-overview/account-overview-types/member-account-overview.types';
import type { ApiSuccess } from '@/core/types/api-response.types';

/** Command service for self-service Member Portal mutations (race-safe & audited). */
@Injectable()
export class MemberAccountOverviewCommandService {
  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly readRepo: MemberAccountOverviewReadRepository,
    private readonly writeRepo: MemberAccountOverviewWriteRepository,
  ) {}

  /** Executes a race-safe daily QR check-in under a member row lock. */
  async qrCheckIn(userId: string): Promise<ApiSuccess<MemberQrCheckInPayload>> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const ipAddress = getCurrentRequestContext()?.client.ipAddress ?? null;
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    const data = await this.unitOfWork.execute(ds, async (session) => {
      const member = await this.readRepo.findMemberByUserId(session.manager, gymId, userId);
      if (!member) {
        throw new MemberAccountOverviewProfileNotFoundException();
      }
      const tz = resolveMemberTimezone(member.branch_timezone);
      const today = formatDateInTimezone(new Date(), tz);
      return this.writeRepo.checkInDailyLocked(session.manager, {
        gymId,
        branchId: member.branch_id,
        memberId: member.id,
        userId,
        today,
        correlationId: requestId,
        ipAddress,
      });
    });

    return {
      success: true,
      message: MEMBER_ACCOUNT_OVERVIEW_MESSAGES.CHECKIN_PROCESSED,
      data,
      requestId,
    };
  }

  /** Updates safe self-service member fields atomically with redacted audit + outbox. */
  async updateProfile(
    userId: string,
    dto: UpdateMemberSelfProfileDto,
  ): Promise<ApiSuccess<MemberProfilePayload>> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const ipAddress = getCurrentRequestContext()?.client.ipAddress ?? null;
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    const updated = await this.unitOfWork.execute(ds, async (session) => {
      const member = await this.readRepo.findMemberByUserId(session.manager, gymId, userId);
      if (!member) {
        throw new MemberAccountOverviewProfileNotFoundException();
      }
      const ok = await this.writeRepo.updateSelfProfile(session.manager, {
        gymId,
        branchId: member.branch_id,
        memberId: member.id,
        userId,
        dto,
        correlationId: requestId,
        ipAddress,
      });
      if (!ok) {
        throw new MemberAccountOverviewProfileNotFoundException();
      }
      const fresh = await this.readRepo.findMemberByUserId(session.manager, gymId, userId);
      if (!fresh) {
        throw new MemberAccountOverviewProfileNotFoundException();
      }
      return fresh;
    });

    return {
      success: true,
      message: MEMBER_ACCOUNT_OVERVIEW_MESSAGES.PROFILE_UPDATED,
      data: MemberAccountOverviewMapper.toProfile(updated),
      requestId,
    };
  }
}
