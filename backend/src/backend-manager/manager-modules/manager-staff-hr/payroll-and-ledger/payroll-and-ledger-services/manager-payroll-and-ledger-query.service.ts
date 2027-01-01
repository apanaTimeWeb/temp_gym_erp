// RESPONSIBILITY: Read-only query orchestration service for payrolls, HR summary, and staff ledger (Rules 15, 16, 71, 118).
// FLOW: QueryController -> QueryService -> ReadRepository -> mappers / PaginationMeta.

import { HttpException, Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import {
  PAYROLL_LEDGER_LIMITS,
  PAYROLL_LEDGER_MESSAGES,
  PAYROLL_LEDGER_PATTERNS,
} from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-constants/manager-payroll-and-ledger.constants';
import { currentMonthInTimezone } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-domain/manager-payroll-and-ledger.domain';
import {
  PayrollInvalidIdException,
  PayrollOperationFailedException,
  PayrollRecordNotFoundException,
  PayrollStaffNotFoundException,
} from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-exceptions/manager-payroll-and-ledger.exceptions';
import {
  toLedgerEntriesWithBalance,
  toPayrollWire,
} from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-mappers/manager-payroll-and-ledger.mapper';
import { ManagerPayrollAndLedgerReadRepository } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-repositories/manager-payroll-and-ledger-read.repository';

import type { ListPayrollsQueryDto } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-dto/manager-payroll-and-ledger-query.dto';
import type {
  HrSummaryWire,
  LedgerEntryWire,
  PaginatedWireResult,
  PayrollWire,
} from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-types/manager-payroll-and-ledger.types';
import type { PaginationMeta } from '@/core/types/pagination.types';

function buildMeta(total: number, page: number, limit: number): PaginationMeta {
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  return { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 };
}

/** Coordinates branch-scoped payroll, summary, and staff ledger reads (never fakes zeros on error). */
@Injectable()
export class ManagerPayrollAndLedgerQueryService {
  private readonly logger = new Logger(ManagerPayrollAndLedgerQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: ManagerPayrollAndLedgerReadRepository,
  ) {}

  async listPayrolls(query: ListPayrollsQueryDto): Promise<PaginatedWireResult<{ payrolls: PayrollWire[]; total: number }>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const page = query.page ?? PAYROLL_LEDGER_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? PAYROLL_LEDGER_LIMITS.DEFAULT_LIMIT;
    try {
      const { rows, total } = await this.readRepo.findPayrolls(gymId, branchId, {
        search: query.search,
        month: query.month,
        status: query.status?.trim().toUpperCase(),
        staffId: query.staffId,
        page,
        limit,
      });
      return {
        data: { payrolls: rows.map(toPayrollWire), total },
        meta: buildMeta(total, page, limit),
        message: PAYROLL_LEDGER_MESSAGES.PAYROLLS_FETCHED,
      };
    } catch (error) {
      return this.rethrowSafe('listPayrolls', error);
    }
  }

  async getPayrollById(id: string): Promise<PayrollWire> {
    if (!PAYROLL_LEDGER_PATTERNS.UUID.test(id)) throw new PayrollInvalidIdException('Invalid payroll ID.');
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    try {
      const row = await this.readRepo.findPayrollById(gymId, branchId, id);
      if (!row) throw new PayrollRecordNotFoundException();
      return toPayrollWire(row);
    } catch (error) {
      return this.rethrowSafe('getPayrollById', error);
    }
  }

  async getHrSummary(): Promise<HrSummaryWire> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    try {
      const tz = await this.readRepo.findBusinessTimezone(gymId);
      return await this.readRepo.getHrSummary(gymId, branchId, currentMonthInTimezone(tz));
    } catch (error) {
      return this.rethrowSafe('getHrSummary', error);
    }
  }

  async getStaffLedger(staffId: string): Promise<{ ledger: LedgerEntryWire[]; total: number }> {
    if (!PAYROLL_LEDGER_PATTERNS.UUID.test(staffId)) throw new PayrollInvalidIdException('Invalid staff ID.');
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    try {
      const { exists, rows } = await this.readRepo.findLedgerByStaff(gymId, branchId, staffId);
      if (!exists) throw new PayrollStaffNotFoundException();
      const ledger = toLedgerEntriesWithBalance(rows);
      return { ledger, total: ledger.length };
    } catch (error) {
      return this.rethrowSafe('getStaffLedger', error);
    }
  }

  private rethrowSafe(op: string, error: unknown): never {
    if (error instanceof HttpException) throw error;
    const reqId = this.tenantContext.getRequestId();
    this.logger.error(`[payroll-and-ledger:${op}] requestId=${reqId}`, error instanceof Error ? error.stack : undefined);
    throw new PayrollOperationFailedException();
  }
}
