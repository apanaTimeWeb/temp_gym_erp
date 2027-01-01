// RESPONSIBILITY: Isolated NestJS test harness wiring attendance-tracking with mocked core infra (Gate 8, Rule 112).
import { Test } from '@nestjs/testing';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { ManagerAttendanceTrackingLookupRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-repositories/manager-attendance-tracking-lookup.repository';
import { ManagerAttendanceTrackingReadRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-repositories/manager-attendance-tracking-read.repository';
import { ManagerAttendanceTrackingWriteRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-repositories/manager-attendance-tracking-write.repository';
import { ManagerAttendanceTrackingOrchestratorService } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-services/manager-attendance-tracking-orchestrator.service';
import { ManagerAttendanceTrackingQueryService } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-services/manager-attendance-tracking-query.service';
import {
  HARNESS_BRANCH_ID,
  HARNESS_GYM_ID,
  HARNESS_REQUEST_ID,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-tests/harness/attendance-tracking.seed';

export interface AttendanceTrackingHarness {
  queryService: ManagerAttendanceTrackingQueryService;
  orchestrator: ManagerAttendanceTrackingOrchestratorService;
  readRepo: { getTenantTimezone: jest.Mock; findPaginated: jest.Mock; getStats: jest.Mock; findHistory: jest.Mock; findById: jest.Mock };
  lookupRepo: { findMemberSnapshots: jest.Mock; findStaffSnapshots: jest.Mock; findActiveMemberOwner: jest.Mock; findActiveStaffOwner: jest.Mock };
  writeRepo: { lockRecordById: jest.Mock; insertRecord: jest.Mock; checkOutRecordById: jest.Mock; recordEventAndAudit: jest.Mock };
  redisCache: { buildKey: jest.Mock; set: jest.Mock };
}

export async function createAttendanceTrackingHarness(): Promise<AttendanceTrackingHarness> {
  const readRepo = { getTenantTimezone: jest.fn().mockResolvedValue('Asia/Kolkata'), findPaginated: jest.fn(), getStats: jest.fn(), findHistory: jest.fn(), findById: jest.fn() };
  const lookupRepo = { findMemberSnapshots: jest.fn(), findStaffSnapshots: jest.fn(), findActiveMemberOwner: jest.fn(), findActiveStaffOwner: jest.fn() };
  const writeRepo = { lockRecordById: jest.fn(), insertRecord: jest.fn(), checkOutRecordById: jest.fn(), recordEventAndAudit: jest.fn() };
  const redisCache = { buildKey: jest.fn((...parts: string[]) => parts.join(':')), set: jest.fn().mockResolvedValue(undefined) };

  const moduleRef = await Test.createTestingModule({
    providers: [
      ManagerAttendanceTrackingQueryService, ManagerAttendanceTrackingOrchestratorService,
      { provide: ManagerAttendanceTrackingReadRepository, useValue: readRepo },
      { provide: ManagerAttendanceTrackingLookupRepository, useValue: lookupRepo },
      { provide: ManagerAttendanceTrackingWriteRepository, useValue: writeRepo },
      { provide: TenantContextService, useValue: { getGymId: () => HARNESS_GYM_ID, getBranchId: () => HARNESS_BRANCH_ID, getRequestId: () => HARNESS_REQUEST_ID } },
      { provide: TenantDataSourceManagerService, useValue: { getCurrentTenantDataSource: jest.fn().mockResolvedValue({}) } },
      {
        provide: UnitOfWorkService,
        useValue: {
          execute: jest.fn(async (_ds: unknown, work: (s: unknown) => Promise<unknown>) => {
            const hooks: Array<() => Promise<void> | void> = [];
            const res = await work({ manager: {}, onAfterCommit: (fn: () => Promise<void> | void) => hooks.push(fn) });
            for (const fn of hooks) await fn();
            return res;
          }),
        },
      },
      { provide: IdempotencyService, useValue: { executeOnce: jest.fn(async (_o: unknown, work: () => Promise<{ statusCode: number; body: unknown }>) => ({ ...(await work()), replayed: false })) } },
      { provide: RedisCacheService, useValue: redisCache },
    ],
  }).compile();

  return {
    queryService: moduleRef.get(ManagerAttendanceTrackingQueryService),
    orchestrator: moduleRef.get(ManagerAttendanceTrackingOrchestratorService),
    readRepo, lookupRepo, writeRepo, redisCache,
  };
}
