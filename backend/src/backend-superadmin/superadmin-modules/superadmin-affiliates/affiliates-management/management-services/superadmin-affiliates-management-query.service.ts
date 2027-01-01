// RESPONSIBILITY: CQRS read service handling affiliate list filtering, UTC date checks, pagination, and detail masking (Rules 12, 53, 94).
// FLOW: QueryController -> QueryService -> ReadRepository + CryptoService -> SuperadminAffiliatesMapper.

import { Injectable } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import {
  SuperadminAffiliateInvalidDateRangeException,
  SuperadminAffiliateNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-exceptions/superadmin-affiliates-management.exceptions';
import { SuperadminAffiliatesMapper } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-mappers/superadmin-affiliates-management.mapper';
import { SuperadminAffiliatesManagementReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-repositories/superadmin-affiliates-management-read.repository';
import { SuperadminAffiliatesManagementCryptoService } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-services/superadmin-affiliates-management-crypto.service';

import type { SuperadminAffiliateListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-dto/superadmin-affiliates-list-query.dto';
import type {
  AffiliatePaginatedResult,
  AffiliateWireItem,
  RawPlatformAffiliateRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-types/superadmin-affiliates-management.types';

/** Read service owning filtered paginated queries and detail lookups for platform_affiliates. */
@Injectable()
export class SuperadminAffiliatesManagementQueryService {
  constructor(
    private readonly cryptoService: SuperadminAffiliatesManagementCryptoService,
    private readonly readRepo: SuperadminAffiliatesManagementReadRepository,
  ) {}

  /** Queries filtered, sorted, paginated affiliates with AES-decrypted & masked bank metadata. */
  async listAffiliates(query: SuperadminAffiliateListQueryDto): Promise<AffiliatePaginatedResult> {
    if (query.startDate && !this.cryptoService.isRealIsoDate(query.startDate)) {
      throw new SuperadminAffiliateInvalidDateRangeException();
    }
    if (query.endDate && !this.cryptoService.isRealIsoDate(query.endDate)) {
      throw new SuperadminAffiliateInvalidDateRangeException();
    }
    if (query.startDate && query.endDate && query.startDate > query.endDate) {
      throw new SuperadminAffiliateInvalidDateRangeException();
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const { rows, total } = await this.readRepo.listAffiliates({
      page,
      limit,
      search: query.search && query.search.length > 0 ? query.search : undefined,
      status: query.status ?? 'ALL',
      startDate: query.startDate,
      endDate: query.endDate,
      sortBy: query.sortBy ?? 'createdAt',
      sortOrder: query.sortOrder === 'asc' ? 'ASC' : 'DESC',
    });

    return {
      data: rows.map((row) => this.toWire(row)),
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  /** Fetches a single affiliate partner by UUID. */
  async getAffiliate(id: string): Promise<AffiliateWireItem> {
    const row = await this.readRepo.findById(id);
    if (!row) throw new SuperadminAffiliateNotFoundException();
    return this.toWire(row);
  }

  private toWire(row: RawPlatformAffiliateRow): AffiliateWireItem {
    const masked = this.cryptoService.decryptAndMask(row.payout_details_encrypted);
    return SuperadminAffiliatesMapper.toWire(SuperadminAffiliatesMapper.toDomain(row, masked));
  }
}
