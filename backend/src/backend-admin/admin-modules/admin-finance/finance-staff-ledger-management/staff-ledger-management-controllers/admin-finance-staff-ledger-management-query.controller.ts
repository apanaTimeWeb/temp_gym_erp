// RESPONSIBILITY: Thin read-only HTTP controller for staff ledger summary and per-staff ledger endpoints with RAG projections (Rules 9, 12, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> QueryService -> ApiSuccess or text/markdown.

import { Controller, Get, HttpStatus, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import {
  StaffLedgerListQueryDto,
  StaffLedgerSummaryQueryDto,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-dto/admin-finance-staff-ledger-management-query.dto';
import {
  FinanceStaffLedgerSummaryResponseDto,
  StaffLedgerEntryResponseDto,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-dto/admin-finance-staff-ledger-management-response.dto';
import { StaffLedgerUnauthenticatedException } from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-exceptions/admin-finance-staff-ledger-management.exceptions';
import {
  mapStaffLedgerEntriesToRag,
  mapStaffLedgerSummaryToRag,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-mappers/admin-finance-staff-ledger-management-rag.mapper';
import { AdminFinanceStaffLedgerManagementQueryService } from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-services/admin-finance-staff-ledger-management-query.service';

import type {
  FinanceStaffLedgerSummaryWire,
  LedgerEntryWire,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-types/admin-finance-staff-ledger-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller owning strictly `GET /admin/hr/summary` and `GET /admin/hr/staff/:id/ledger` (zero collision with Unit 4's `/admin/hr/staff`). */
@ApiTags('Admin — Finance Staff Ledger')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/hr')
export class AdminFinanceStaffLedgerManagementQueryController {
  constructor(private readonly queryService: AdminFinanceStaffLedgerManagementQueryService) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<FinanceStaffLedgerSummaryWire>(mapStaffLedgerSummaryToRag)
  @Get('summary')
  @ApiOperation({ summary: 'Fetch real staff payroll, dues, and advance ledger summary KPIs' })
  @ApiResponse({ status: HttpStatus.OK, type: FinanceStaffLedgerSummaryResponseDto })
  async fetchSummary(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: StaffLedgerSummaryQueryDto,
  ): Promise<FinanceStaffLedgerSummaryWire> {
    if (!actor) throw new StaffLedgerUnauthenticatedException();
    return this.queryService.fetchSummary(query);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<LedgerEntryWire[]>(mapStaffLedgerEntriesToRag)
  @Get('staff/:id/ledger')
  @ApiParam({ name: 'id', description: 'Staff member UUID scoped to authenticated gym.' })
  @ApiOperation({ summary: 'List immutable double-entry ledger rows with exact running balances' })
  @ApiResponse({ status: HttpStatus.OK, type: [StaffLedgerEntryResponseDto] })
  async fetchStaffLedger(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') staffId: string,
    @Query() query: StaffLedgerListQueryDto,
  ): Promise<LedgerEntryWire[]> {
    if (!actor) throw new StaffLedgerUnauthenticatedException();
    return this.queryService.fetchStaffLedger(staffId, query);
  }
}
