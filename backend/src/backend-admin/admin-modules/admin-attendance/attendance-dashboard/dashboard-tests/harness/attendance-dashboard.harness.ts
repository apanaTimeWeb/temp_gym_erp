// RESPONSIBILITY: Standalone NestJS DI test harness mounting AttendanceDashboard controllers with stubbed infra.
// FLOW: Unit tests -> createAttendanceHarness() -> isolated controller/service/orchestrator invocation.

import { Test, type TestingModule } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { AdminAttendanceDashboardCommandController } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-controllers/admin-attendance-dashboard-command.controller';
import { AdminAttendanceDashboardQueryController } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-controllers/admin-attendance-dashboard-query.controller';
import { AdminAttendanceDashboardMemberReadRepository } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-repositories/admin-attendance-dashboard-member-read.repository';
import { AdminAttendanceDashboardStaffReadRepository } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-repositories/admin-attendance-dashboard-staff-read.repository';
import { AdminAttendanceDashboardWriteRepository } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-repositories/admin-attendance-dashboard-write.repository';
import { AdminAttendanceDashboardOrchestratorService } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-services/admin-attendance-dashboard-orchestrator.service';
import { AdminAttendanceDashboardQueryService } from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-services/admin-attendance-dashboard-query.service';

export interface AttendanceHarness {
  readonly moduleRef: TestingModule;
  readonly queryController: AdminAttendanceDashboardQueryController;
  readonly commandController: AdminAttendanceDashboardCommandController;
}

export interface AttendanceHarnessOverrides {
  readonly tenantContext?: Partial<TenantContextService>;
  readonly tenantDbManager?: Partial<TenantDataSourceManagerService>;
  readonly unitOfWork?: Partial<UnitOfWorkService>;
  readonly idempotency?: Partial<IdempotencyService>;
  readonly memberRepo?: Partial<AdminAttendanceDashboardMemberReadRepository>;
  readonly staffRepo?: Partial<AdminAttendanceDashboardStaffReadRepository>;
  readonly writeRepo?: Partial<AdminAttendanceDashboardWriteRepository>;
  readonly redisCache?: Partial<RedisCacheService>;
}

/** Compiles an isolated DI graph for `admin-attendance/attendance-dashboard`. */
export async function createAttendanceHarness(
  overrides: AttendanceHarnessOverrides,
): Promise<AttendanceHarness> {
  const moduleRef = await Test.createTestingModule({
    controllers: [
      AdminAttendanceDashboardQueryController,
      AdminAttendanceDashboardCommandController,
    ],
    providers: [
      AdminAttendanceDashboardQueryService,
      AdminAttendanceDashboardOrchestratorService,
      { provide: TenantContextService, useValue: overrides.tenantContext ?? {} },
      { provide: TenantDataSourceManagerService, useValue: overrides.tenantDbManager ?? {} },
      { provide: UnitOfWorkService, useValue: overrides.unitOfWork ?? {} },
      { provide: IdempotencyService, useValue: overrides.idempotency ?? {} },
      { provide: AdminAttendanceDashboardMemberReadRepository, useValue: overrides.memberRepo ?? {} },
      { provide: AdminAttendanceDashboardStaffReadRepository, useValue: overrides.staffRepo ?? {} },
      { provide: AdminAttendanceDashboardWriteRepository, useValue: overrides.writeRepo ?? {} },
      { provide: RedisCacheService, useValue: overrides.redisCache ?? {} },
    ],
  }).compile();

  return {
    moduleRef,
    queryController: moduleRef.get(AdminAttendanceDashboardQueryController),
    commandController: moduleRef.get(AdminAttendanceDashboardCommandController),
  };
}
