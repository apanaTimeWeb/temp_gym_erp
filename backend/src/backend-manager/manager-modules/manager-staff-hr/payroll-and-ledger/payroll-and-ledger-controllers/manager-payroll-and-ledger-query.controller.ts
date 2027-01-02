// RESPONSIBILITY: Thin read-only HTTP controller for payroll list/detail, HR summary, and staff ledger (Rules 9, 48, 83, 117).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> QueryController -> QueryService -> ApiSuccess or text/markdown.

import { Optional } from '@nestjs/common';
import { Controller, Get, HttpStatus, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RagResponse } from '@/core/decorators/rag-response.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import {
  ListPayrollsQueryDto,
  PayrollFormatQueryDto,
} from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-dto/manager-payroll-and-ledger-query.dto';
import {
  HrSummaryResponseDto,
  PayrollListResponseDto,
  PayrollRecordResponseDto,
} from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-dto/manager-payroll-and-ledger-response.dto';
import { PayrollUnauthenticatedException } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-exceptions/manager-payroll-and-ledger.exceptions';
import {
  mapHrSummaryToRag,
  mapLedgerToRag,
  mapPayrollDetailToRag,
  mapPayrollsToRag,
} from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-mappers/manager-payroll-and-ledger.mapper';
import { ManagerPayrollAndLedgerCalculationService, type ManagerPayrollCalculationBreakdown } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-services/manager-payroll-and-ledger-calculation.service';
import { ManagerPayrollAndLedgerQueryService } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-services/manager-payroll-and-ledger-query.service';

import type {
  HrSummaryWire,
  LedgerEntryWire,
  PaginatedWireResult,
  PayrollWire,
} from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-types/manager-payroll-and-ledger.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query controller owning payroll/summary/ledger GET endpoints 1:1. */
@ApiTags('Manager — Payroll & Ledger')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/hr')
export class ManagerPayrollAndLedgerQueryController {
  constructor(
    private readonly queryService: ManagerPayrollAndLedgerQueryService,
    @Optional() private readonly calcService?: ManagerPayrollAndLedgerCalculationService,
    @Optional() private readonly tenantContext?: TenantContextService,
  ) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('payrolls/calculate')
  @ApiOperation({ summary: 'Preview branch staff payroll breakdown (leaves, advances, PT)' })
  async calculatePayroll(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query('staffId') staffId: string,
    @Query('month') month: string,
    @Query('ptCommissionRateBps') ptCommissionRateBps?: string,
  ): Promise<ManagerPayrollCalculationBreakdown> {
    if (!actor || !this.calcService || !this.tenantContext) throw new PayrollUnauthenticatedException();
    const bps = ptCommissionRateBps ? Number(ptCommissionRateBps) : 0;
    return this.calcService.calculateBreakdown(
      this.tenantContext.getGymId(), this.tenantContext.getBranchId(), staffId, month, Number.isFinite(bps) ? bps : 0,
    );
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<{ payrolls: PayrollWire[]; total: number }>(mapPayrollsToRag)
  @Get('payrolls')
  @ApiOperation({ summary: 'List branch payrolls' })
  @ApiResponse({ status: HttpStatus.OK, type: PayrollListResponseDto })
  async listPayrolls(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() query: ListPayrollsQueryDto,
  ): Promise<PaginatedWireResult<{ payrolls: PayrollWire[]; total: number }>> {
    if (!actor) throw new PayrollUnauthenticatedException();
    return this.queryService.listPayrolls(query);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<PayrollWire>(mapPayrollDetailToRag)
  @Get('payrolls/:id')
  @ApiOperation({ summary: 'Get single payroll record' })
  @ApiResponse({ status: HttpStatus.OK, type: PayrollRecordResponseDto })
  async getPayrollById(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Query() _query: PayrollFormatQueryDto,
  ): Promise<PayrollWire> {
    if (!actor) throw new PayrollUnauthenticatedException();
    return this.queryService.getPayrollById(id);
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<HrSummaryWire>(mapHrSummaryToRag)
  @Get('summary')
  @ApiOperation({ summary: 'Fetch branch HR & payroll summary' })
  @ApiResponse({ status: HttpStatus.OK, type: HrSummaryResponseDto })
  async getHrSummary(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Query() _query: PayrollFormatQueryDto,
  ): Promise<HrSummaryWire> {
    if (!actor) throw new PayrollUnauthenticatedException();
    return this.queryService.getHrSummary();
  }

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @RagResponse<{ ledger: LedgerEntryWire[]; total: number }>(mapLedgerToRag)
  @Get('ledger/:staffId')
  @ApiOperation({ summary: 'Fetch chronological immutable staff ledger' })
  async getStaffLedger(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('staffId') staffId: string,
    @Query() _query: PayrollFormatQueryDto,
  ): Promise<{ ledger: LedgerEntryWire[]; total: number }> {
    if (!actor) throw new PayrollUnauthenticatedException();
    return this.queryService.getStaffLedger(staffId);
  }
}
