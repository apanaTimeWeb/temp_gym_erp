// RESPONSIBILITY: Contract tests verifying zero exports on leaf module and 401 guards across all 9 endpoints (Rules 0A.2, 12, 83).
// FLOW: Jest -> module metadata + controller auth assertions.

import { MODULE_METADATA } from '@nestjs/common/constants';

import { SuperadminJobsBulkCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-controllers/superadmin-jobs-bulk-command.controller';
import { SuperadminJobsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-controllers/superadmin-jobs-command.controller';
import { SuperadminJobsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-controllers/superadmin-jobs-query.controller';
import { SuperadminJobsUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-exceptions/superadmin-jobs.exceptions';
import { createJobsTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-tests/harness/jobs.harness';
import { JOBS_SEED_IDS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-tests/harness/jobs.seed';
import { SystemOpsJobsModule } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/system-ops-jobs.module';

import type { Response } from 'express';

describe('SuperadminJobs contract', () => {
  it('declares zero module exports on autonomous leaf module', () => {
    const leafExports = Reflect.getMetadata(MODULE_METADATA.EXPORTS, SystemOpsJobsModule) as
      unknown[] | undefined;
    expect(leafExports ?? []).toEqual([]);
  });

  it('throws 401 when CurrentUser actor is missing across all 9 endpoints', async () => {
    const moduleRef = await createJobsTestHarness({ readRepo: {}, writeRepo: {} });
    const q = moduleRef.get(SuperadminJobsQueryController);
    const b = moduleRef.get(SuperadminJobsBulkCommandController);
    const c = moduleRef.get(SuperadminJobsCommandController);
    const res = { status: jest.fn(), setHeader: jest.fn() } as unknown as Response;
    const k = '550e8400-e29b-41d4-a716-446655443010';
    const id = JOBS_SEED_IDS.JOB_PENDING_BILLING_ID;

    await expect(q.listJobs(undefined, { page: 1, limit: 10, format: 'json' })).rejects.toThrow(
      SuperadminJobsUnauthenticatedException,
    );
    await expect(q.getQueueHealth(undefined)).rejects.toThrow(
      SuperadminJobsUnauthenticatedException,
    );
    await expect(b.retryAll(undefined, k, undefined, res)).rejects.toThrow(
      SuperadminJobsUnauthenticatedException,
    );
    await expect(b.clearCompleted(undefined, k, undefined, res)).rejects.toThrow(
      SuperadminJobsUnauthenticatedException,
    );
    await expect(b.bulkRetry(undefined, { ids: [id] }, k, undefined, res)).rejects.toThrow(
      SuperadminJobsUnauthenticatedException,
    );
    await expect(b.bulkDelete(undefined, { ids: [id] }, k, undefined, res)).rejects.toThrow(
      SuperadminJobsUnauthenticatedException,
    );
    await expect(c.retryJob(undefined, id, k, undefined, res)).rejects.toThrow(
      SuperadminJobsUnauthenticatedException,
    );
    await expect(c.cancelJob(undefined, id, k, undefined, res)).rejects.toThrow(
      SuperadminJobsUnauthenticatedException,
    );
    await expect(c.deleteJob(undefined, id, k, undefined, res)).rejects.toThrow(
      SuperadminJobsUnauthenticatedException,
    );
  });
});
