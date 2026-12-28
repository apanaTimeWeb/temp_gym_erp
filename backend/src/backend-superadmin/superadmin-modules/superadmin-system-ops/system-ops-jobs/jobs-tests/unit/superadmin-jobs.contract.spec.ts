// RESPONSIBILITY: Contract tests verifying zero exports, static-before-:id controller order, 401 guards, ResponseInterceptor envelopes, and secret-free RAG projections (Rules 0A.2, 12, 83, 117).
// FLOW: Jest -> module metadata + controller auth + ResponseInterceptor assertions.

import { type CallHandler, type ExecutionContext } from '@nestjs/common';
import { MODULE_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';

import { firstValueFrom, of } from 'rxjs';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { ResponseInterceptor } from '@/core/interceptors/response.interceptor';

import { SuperadminJobsBulkCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-controllers/superadmin-jobs-bulk-command.controller';
import { SuperadminJobsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-controllers/superadmin-jobs-command.controller';
import { SuperadminJobsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-controllers/superadmin-jobs-query.controller';
import { SuperadminJobsUnauthenticatedException } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-exceptions/superadmin-jobs.exceptions';
import { createJobsTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-tests/harness/jobs.harness';
import { JOBS_SEED_IDS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-tests/harness/jobs.seed';
import { SystemOpsJobsModule } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/system-ops-jobs.module';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

const TEST_ACTOR: AuthenticatedActor = {
  userId: '11111111-1111-4111-8111-111111111111',
  role: UserRole.SUPERADMIN,
  deviceSessionId: '22222222-2222-4222-8222-222222222222',
  permVersion: 1,
};

function makeContext(
  handler: (...args: never[]) => unknown,
  query: Record<string, unknown> = {},
): { ctx: ExecutionContext; setHeader: jest.Mock } {
  const setHeader = jest.fn();
  const ctx = {
    getHandler: () => handler,
    getClass: () => SuperadminJobsQueryController,
    switchToHttp: () => ({
      getRequest: () => ({ method: 'GET', query }),
      getResponse: () => ({ getHeader: () => undefined, setHeader }),
    }),
  } as unknown as ExecutionContext;
  return { ctx, setHeader };
}

describe('SuperadminJobs contract', () => {
  it('declares zero module exports and registers static bulk routes before dynamic :id controller', () => {
    const leafExports = Reflect.getMetadata(MODULE_METADATA.EXPORTS, SystemOpsJobsModule) as
      unknown[] | undefined;
    expect(leafExports ?? []).toEqual([]);

    const controllers = (Reflect.getMetadata(MODULE_METADATA.CONTROLLERS, SystemOpsJobsModule) ??
      []) as unknown[];
    const bulkIdx = controllers.indexOf(SuperadminJobsBulkCommandController);
    const itemIdx = controllers.indexOf(SuperadminJobsCommandController);
    expect(bulkIdx).toBeGreaterThanOrEqual(0);
    expect(itemIdx).toBeGreaterThan(bulkIdx);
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

  it('wraps GET endpoints in canonical ApiSuccess envelopes (top-level meta, no statusCode) and emits secret-free RAG markdown', async () => {
    const moduleRef = await createJobsTestHarness({
      readRepo: {
        listJobs: jest.fn().mockResolvedValue({
          items: [
            {
              id: JOBS_SEED_IDS.JOB_PENDING_BILLING_ID,
              event_name: 'billing.invoice.generate',
              gym_id: JOBS_SEED_IDS.GYM_REF_ID,
              status: OutboxEventStatus.PENDING,
              attempts: 1,
              last_error: null,
              payload: { apiKey: 'mock_api_key_redaction_probe', invoiceId: 'inv-1' },
              occurred_at: '2026-12-28T10:00:00.000Z',
              published_at: null,
              created_at: '2026-12-28T10:00:00.000Z',
            },
          ],
          total: 1,
        }),
        getQueueHealthAggregates: jest.fn().mockResolvedValue([
          {
            name: 'billing',
            waiting: 1,
            failed_24h: 0,
            dead_letter: 0,
            oldest_waiting_minutes: 5,
          },
        ]),
        listRecentFailures: jest.fn().mockResolvedValue([]),
      },
      writeRepo: {},
    });
    const q = moduleRef.get(SuperadminJobsQueryController);
    const interceptor = new ResponseInterceptor(new Reflector());

    const listPayload = await q.listJobs(TEST_ACTOR, { page: 1, limit: 10, format: 'json' });
    const listJson = await firstValueFrom(
      interceptor.intercept(
        makeContext(SuperadminJobsQueryController.prototype.listJobs).ctx,
        { handle: () => of(listPayload) } as CallHandler,
      ),
    );
    expect(listJson).toMatchObject({
      success: true,
      message: expect.any(String),
      data: expect.any(Array),
      meta: {
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
      requestId: expect.any(String),
    });
    expect(listJson).not.toHaveProperty('statusCode');

    const healthPayload = await q.getQueueHealth(TEST_ACTOR);
    const healthJson = await firstValueFrom(
      interceptor.intercept(
        makeContext(SuperadminJobsQueryController.prototype.getQueueHealth).ctx,
        { handle: () => of(healthPayload) } as CallHandler,
      ),
    );
    expect(healthJson).toMatchObject({
      success: true,
      message: expect.any(String),
      data: {
        summary: expect.any(Object),
        queues: expect.any(Array),
        recentFailures: expect.any(Array),
      },
      requestId: expect.any(String),
    });
    expect(healthJson).not.toHaveProperty('statusCode');

    const listRagCall = makeContext(SuperadminJobsQueryController.prototype.listJobs, {
      format: 'rag',
    });
    const listRag = await firstValueFrom(
      interceptor.intercept(listRagCall.ctx, { handle: () => of(listPayload) } as CallHandler),
    );
    expect(listRagCall.setHeader).toHaveBeenCalledWith(
      'content-type',
      'text/markdown; charset=utf-8',
    );
    expect(String(listRag)).toContain('# Background Jobs');
    expect(String(listRag)).not.toContain('mock_api_key_redaction_probe');

    const healthRag = await firstValueFrom(
      interceptor.intercept(
        makeContext(SuperadminJobsQueryController.prototype.getQueueHealth, {
          format: 'rag',
        }).ctx,
        { handle: () => of(healthPayload) } as CallHandler,
      ),
    );
    expect(String(healthRag)).toContain('# Queue Health Summary');
    expect(String(healthRag)).not.toContain('mock_api_key_redaction_probe');
  });
});
