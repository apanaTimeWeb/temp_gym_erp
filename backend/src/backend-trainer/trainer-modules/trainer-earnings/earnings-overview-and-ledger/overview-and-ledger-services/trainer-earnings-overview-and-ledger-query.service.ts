// RESPONSIBILITY: Read-side service serving earnings overview, KPIs, pending payouts, and paginated history (Rules 14, 15, 94, 109).
// FLOW: QueryController -> QueryService -> ReadRepository -> Mapper -> { data, meta, message }.

import { Injectable } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import {
  TRAINER_EARNINGS_DEFAULT_LIMIT,
  TRAINER_EARNINGS_DEFAULT_PAGE,
  TRAINER_EARNINGS_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-constants/trainer-earnings-overview-and-ledger.constants';
import { normalizeDateRange } from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-domain/trainer-earnings-overview-and-ledger.domain';
import { TrainerEarningsStaffMissingException } from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-exceptions/trainer-earnings-overview-and-ledger.exceptions';
import {
  mapEarningsKpisToWire,
  mapPayrollHistoryToWire,
  mapPendingPayrollToWire,
} from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-mappers/trainer-earnings-overview-and-ledger.mapper';
import { TrainerEarningsReadRepository } from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-repositories/trainer-earnings-overview-and-ledger-read.repository';

import type { TrainerEarningsQueryDto } from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-dto/trainer-earnings-overview-and-ledger-query.dto';
import type {
  RawEarningsStaffRow,
  TrainerEarningsDataWire,
  TrainerEarningsHistoryRowWire,
  TrainerEarningsKpisWire,
  TrainerEarningsPaginatedResult,
  TrainerEarningsPendingPayoutWire,
  TrainerEarningsSimpleResult,
} from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-types/trainer-earnings-overview-and-ledger.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query service for trainer earnings overview and ledger history. */
@Injectable()
export class TrainerEarningsQueryService {
  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: TrainerEarningsReadRepository,
  ) {}

  private async resolveStaffContext(actor: AuthenticatedActor): Promise<{
    gymId: string;
    branchId: string | null;
    staff: RawEarningsStaffRow;
  }> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
    const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
    if (!staff) throw new TrainerEarningsStaffMissingException();
    return { gymId, branchId, staff };
  }

  /** Serves combined overview payload including ISSUE-033 pagination fields + canonical meta. */
  async getEarningsData(
    actor: AuthenticatedActor,
    query: TrainerEarningsQueryDto,
  ): Promise<TrainerEarningsPaginatedResult<TrainerEarningsDataWire>> {
    const { gymId, branchId, staff } = await this.resolveStaffContext(actor);
    const { startDate, endDate } = normalizeDateRange(query.startDate, query.endDate);
    const page = query.page ?? TRAINER_EARNINGS_DEFAULT_PAGE;
    const limit = query.limit ?? TRAINER_EARNINGS_DEFAULT_LIMIT;
    const [kpiRow, sessionsCompleted, pendingRows, historyPage] = await Promise.all([
      this.readRepo.findEarningsKpis(gymId, branchId, staff.id, startDate, endDate),
      this.readRepo.countCompletedSessions(gymId, branchId, staff.id, startDate, endDate),
      this.readRepo.findPendingPayrolls(gymId, branchId, staff.id),
      this.readRepo.findHistoryPage({
        gymId,
        branchId,
        staffId: staff.id,
        startDate,
        endDate,
        search: query.search,
        status: query.status,
        type: query.type,
        sortBy: query.sortBy ?? 'date',
        sortDirection: query.sortDirection ?? 'desc',
        page,
        limit,
      }),
    ]);
    const meta = buildPaginationMeta(historyPage.total, page, limit);
    return {
      data: {
        kpis: mapEarningsKpisToWire(kpiRow, sessionsCompleted, staff.currency, staff.has_bank_account),
        pendingPayouts: pendingRows.map(mapPendingPayrollToWire),
        history: historyPage.rows.map(mapPayrollHistoryToWire),
        historyTotal: historyPage.total,
        historyPage: page,
        historyLimit: limit,
        totalPages: meta.totalPages,
      },
      meta,
      message: TRAINER_EARNINGS_MESSAGES.DATA_FETCHED,
    };
  }

  /** Serves standalone KPI summary slice. */
  async getKpis(actor: AuthenticatedActor): Promise<TrainerEarningsSimpleResult<TrainerEarningsKpisWire>> {
    const { gymId, branchId, staff } = await this.resolveStaffContext(actor);
    const [kpiRow, sessionsCompleted] = await Promise.all([
      this.readRepo.findEarningsKpis(gymId, branchId, staff.id, null, null),
      this.readRepo.countCompletedSessions(gymId, branchId, staff.id, null, null),
    ]);
    return {
      data: mapEarningsKpisToWire(kpiRow, sessionsCompleted, staff.currency, staff.has_bank_account),
      message: TRAINER_EARNINGS_MESSAGES.KPIS_FETCHED,
    };
  }

  /** Serves standalone pending payouts slice. */
  async getPending(actor: AuthenticatedActor): Promise<TrainerEarningsSimpleResult<TrainerEarningsPendingPayoutWire[]>> {
    const { gymId, branchId, staff } = await this.resolveStaffContext(actor);
    const rows = await this.readRepo.findPendingPayrolls(gymId, branchId, staff.id);
    return { data: rows.map(mapPendingPayrollToWire), message: TRAINER_EARNINGS_MESSAGES.PENDING_FETCHED };
  }

  /** Serves standalone paginated ledger history slice. */
  async getHistory(
    actor: AuthenticatedActor,
    query: TrainerEarningsQueryDto,
  ): Promise<TrainerEarningsPaginatedResult<TrainerEarningsHistoryRowWire[]>> {
    const { gymId, branchId, staff } = await this.resolveStaffContext(actor);
    const { startDate, endDate } = normalizeDateRange(query.startDate, query.endDate);
    const page = query.page ?? TRAINER_EARNINGS_DEFAULT_PAGE;
    const limit = query.limit ?? TRAINER_EARNINGS_DEFAULT_LIMIT;
    const { rows, total } = await this.readRepo.findHistoryPage({
      gymId,
      branchId,
      staffId: staff.id,
      startDate,
      endDate,
      search: query.search,
      status: query.status,
      type: query.type,
      sortBy: query.sortBy ?? 'date',
      sortDirection: query.sortDirection ?? 'desc',
      page,
      limit,
    });
    return {
      data: rows.map(mapPayrollHistoryToWire),
      meta: buildPaginationMeta(total, page, limit),
      message: TRAINER_EARNINGS_MESSAGES.HISTORY_FETCHED,
    };
  }
}
