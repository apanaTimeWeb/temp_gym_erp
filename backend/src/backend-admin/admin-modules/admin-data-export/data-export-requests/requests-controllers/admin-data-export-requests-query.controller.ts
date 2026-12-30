// RESPONSIBILITY: Thin read-only controller for GET /api/v1/admin/data-export/branches returning real tenant branches for export scope (Rules 12, 48, 83, 1:1 ownership).
// FLOW: JwtAuthGuard + RolesGuard(ADMIN) -> QueryController -> ReadRepository(TENANT_DB scoped by JWT gymId) -> ApiSuccess.

import { Controller, Get, Header, HttpStatus, Logger } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import { DATA_EXPORT_MESSAGES } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-constants/admin-data-export-requests.constants';
import { DataExportBranchItemDto } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-dto/admin-data-export-requests-response.dto';
import {
  DataExportMutationFailedException,
  DataExportUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-exceptions/admin-data-export-requests.exceptions';
import { AdminDataExportRequestsReadRepository } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-repositories/admin-data-export-requests-read.repository';

import type { DataExportBranchesResult } from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-types/admin-data-export-requests.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read controller owning strictly `GET /api/v1/admin/data-export/branches`. */
@ApiTags('Admin — Data Export Requests')
@ApiBearerAuth('jwt')
@Roles(UserRole.ADMIN)
@Controller('admin/data-export')
export class AdminDataExportRequestsQueryController {
  private readonly logger = new Logger(AdminDataExportRequestsQueryController.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: AdminDataExportRequestsReadRepository,
  ) {}

  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)
  @Get('branches')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'List active tenant branches available for export targeting' })
  @ApiResponse({ status: HttpStatus.OK, type: [DataExportBranchItemDto] })
  async listBranches(
    @CurrentUser() actor: AuthenticatedActor | undefined,
  ): Promise<DataExportBranchesResult> {
    if (!actor) throw new DataExportUnauthenticatedException();
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const branches = await this.readRepo.listActiveBranches(gymId);
      return {
        success: true,
        message: DATA_EXPORT_MESSAGES.BRANCHES_FETCHED,
        data: branches,
        requestId,
      };
    } catch (error) {
      this.logger.error(`Data export branches lookup failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new DataExportMutationFailedException();
    }
  }
}
