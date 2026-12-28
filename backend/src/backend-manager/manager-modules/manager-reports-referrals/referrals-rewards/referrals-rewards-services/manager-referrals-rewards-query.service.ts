// RESPONSIBILITY: Read-only query service for referral KPIs, paginated list, and single detail lookups (Rules 12, 39, 106).
// FLOW: QueryController -> QueryService -> ReadRepo -> Mapper -> ApiSuccess<T>.

import { Injectable, Logger } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import {
  REFERRAL_LIMITS,
  REFERRAL_PATTERNS,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-constants/manager-referrals-rewards.constants';
import {
  ReferralInvalidIdException,
  ReferralNotFoundException,
  ReferralQueryFailedException,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-exceptions/manager-referrals-rewards.exceptions';
import {
  toReferralDomain,
  toReferralWire,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-mappers/manager-referrals-rewards.mapper';
import { ManagerReferralsRewardsReadRepository } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-repositories/manager-referrals-rewards-read.repository';

import type { ManagerReferralsListQueryDto } from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-dto/manager-referrals-rewards-query.dto';
import type {
  ReferralKpisWire,
  ReferralListServiceResult,
  ReferralWire,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-types/manager-referrals-rewards.types';

/** Read service enforcing tenant/branch scoping and propagating DB failures honestly (never returning fake 0s). */
@Injectable()
export class ManagerReferralsRewardsQueryService {
  private readonly logger = new Logger(ManagerReferralsRewardsQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: ManagerReferralsRewardsReadRepository,
  ) {}

  /** Computes authoritative branch referral KPIs directly from TENANT_DB. */
  async fetchKpis(): Promise<ReferralKpisWire> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    try {
      return await this.readRepo.fetchKpis(gymId, branchId);
    } catch (error) {
      this.logger.error(
        `Referral KPIs query failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new ReferralQueryFailedException();
    }
  }

  /** Lists paginated referrals matching optional search and status filter. */
  async findAllReferrals(query: ManagerReferralsListQueryDto): Promise<ReferralListServiceResult> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const page = query.page ?? REFERRAL_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? REFERRAL_LIMITS.DEFAULT_LIMIT;

    try {
      const { rows, total } = await this.readRepo.findPaginated({
        gymId,
        branchId,
        page,
        limit,
        search: query.search,
        status: query.status,
      });
      return {
        data: rows.map((row) => toReferralWire(toReferralDomain(row))),
        meta: buildPaginationMeta(total, page, limit),
      };
    } catch (error) {
      this.logger.error(
        `Referral list query failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new ReferralQueryFailedException();
    }
  }

  /** Fetches a single referral by UUID inside caller branch scope (400 invalid UUID, 404 absent). */
  async findReferralByIdOrThrow(id: string): Promise<ReferralWire> {
    if (!REFERRAL_PATTERNS.UUID.test(id)) throw new ReferralInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();

    try {
      const row = await this.readRepo.findById(gymId, branchId, id);
      if (!row) throw new ReferralNotFoundException();
      return toReferralWire(toReferralDomain(row));
    } catch (error) {
      if (error instanceof ReferralNotFoundException) throw error;
      this.logger.error(
        `Referral detail query failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new ReferralQueryFailedException();
    }
  }
}
