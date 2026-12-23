// RESPONSIBILITY: Behavior-level unit tests for system-ops-jobs mapping, redaction, state transitions, and RAG escaping (Rules 52, 101, 117).
// FLOW: Jest -> domain helpers, mappers, QueryService, OrchestratorService.

import { OutboxEventStatus } from '@/core/entities/events-outbox.entity';

import { JOBS_CANCELLED_SENTINEL } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-constants/superadmin-jobs.constants';
import {
  BackgroundJobFilterStatus,
  BackgroundJobStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-constants/superadmin-jobs.enums';
import {
  extractQueueName,
  mapOutboxStatusToJobStatus,
  normalizeJobIds,
  sanitizeFailureReason,
  sanitizeJobPayload,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-domain/superadmin-jobs.domain';
import {
  SuperadminJobInvalidStateException,
  SuperadminJobNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-exceptions/superadmin-jobs.exceptions';
import {
  mapJobsListToRag,
  mapQueueHealthToRag,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-mappers/superadmin-jobs-rag.mapper';
import { SuperadminJobsMapper } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-mappers/superadmin-jobs.mapper';
import { SuperadminJobsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-services/superadmin-jobs-orchestrator.service';
import { SuperadminJobsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-services/superadmin-jobs-query.service';
import { JOBS_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-tests/fixtures/superadmin-jobs-mock-scenarios';
import { createJobsTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-tests/harness/jobs.harness';
import { JOBS_SEED_IDS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-tests/harness/jobs.seed';

import type { RawOutboxJobRow } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-types/superadmin-jobs.types';

const BASE_ROW: RawOutboxJobRow = {
  id: JOBS_SEED_IDS.JOB_PENDING_BILLING_ID,
  event_name: 'billing.invoice.generate',
  gym_id: JOBS_SEED_IDS.GYM_REF_ID,
  status: OutboxEventStatus.PENDING,
  attempts: 0,
  last_error: null,
  payload: {
    invoiceRef: 'INV-1',
    apiKey: 'secret_123',
    nested: { email: 'user@example.com', amount: 500 },
  },
  occurred_at: '2026-12-23T10:00:00.000Z',
  published_at: null,
  created_at: '2026-12-23T10:00:00.000Z',
};

describe('SuperadminJobs unit', () => {
  it('maps events_outbox statuses, cancel sentinel, queue prefix, and redacted payloads', () => {
    expect(extractQueueName('Billing.Invoice.Generate')).toBe('billing');
    expect(extractQueueName('')).toBe('default');
    expect(mapOutboxStatusToJobStatus(OutboxEventStatus.PENDING, null)).toBe(
      BackgroundJobStatus.DELAYED,
    );
    expect(mapOutboxStatusToJobStatus(OutboxEventStatus.PUBLISHED, null)).toBe(
      BackgroundJobStatus.COMPLETED,
    );
    expect(mapOutboxStatusToJobStatus(OutboxEventStatus.FAILED, 'timeout')).toBe(
      BackgroundJobStatus.FAILED,
    );
    expect(mapOutboxStatusToJobStatus(OutboxEventStatus.FAILED, JOBS_CANCELLED_SENTINEL)).toBe(
      BackgroundJobStatus.CANCELLED,
    );
    expect(sanitizeFailureReason(JOBS_CANCELLED_SENTINEL)).toBe('Cancelled by Superadmin.');
    expect(sanitizeFailureReason('Line 1 error\nstack=secret')).toBe('Line 1 error');
    expect(sanitizeJobPayload(BASE_ROW.payload)).toEqual({
      invoiceRef: 'INV-1',
      apiKey: '[REDACTED]',
      nested: { email: '[REDACTED]', amount: 500 },
    });
    expect(normalizeJobIds([' b ', 'a', 'b'])).toEqual(['a', 'b']);

    const mapped = SuperadminJobsMapper.toJobWire(BASE_ROW);
    expect(mapped.queueName).toBe('billing');
    expect(mapped.status).toBe(BackgroundJobStatus.DELAYED);
    expect((mapped.payload as Record<string, unknown>).apiKey).toBe('[REDACTED]');
    expect(JOBS_MOCK_SCENARIOS.EMPTY.jobs).toHaveLength(0);
  });

  it('enforces PaginationMeta >= 1 totalPages and escapes Markdown without payload leaks', async () => {
    const moduleRef = await createJobsTestHarness({
      readRepo: {
        listJobs: jest.fn().mockResolvedValue({ items: [], total: 0 }),
        getQueueHealthAggregates: jest.fn().mockResolvedValue([
          {
            name: 'webhook|ops',
            waiting: 2,
            failed_24h: 1,
            dead_letter: 1,
            oldest_waiting_minutes: 15,
          },
        ]),
        listRecentFailures: jest.fn().mockResolvedValue([
          {
            ...BASE_ROW,
            event_name: 'webhook|ops.deliver',
            status: OutboxEventStatus.FAILED,
            last_error: '502\npassword=raw',
          },
        ]),
      },
      writeRepo: {},
    });
    const service = moduleRef.get(SuperadminJobsQueryService);
    const listRes = await service.listJobs({
      page: 1,
      limit: 10,
      format: 'json',
      status: BackgroundJobFilterStatus.ACTIVE,
    });
    expect(listRes.data).toEqual([]);
    expect(listRes.meta.totalPages).toBe(1);
    expect(listRes.meta.hasNextPage).toBe(false);

    const health = await service.getQueueHealth();
    expect(health.summary.waiting).toBe(2);
    expect(health.summary.running).toBe(0);
    expect(health.recentFailures[0]?.reason).toBe('502');

    const mdList = mapJobsListToRag([
      {
        ...SuperadminJobsMapper.toJobWire(BASE_ROW),
        jobName: 'billing|pipe\nnewline',
      },
    ]);
    expect(mdList).toContain('billing\\|pipe newline');
    expect(mdList).not.toContain('secret_123');
    expect(mdList).not.toContain('INV-1');
    expect(mapQueueHealthToRag(health)).toContain('# Queue Health Summary');
  });

  it('guards retry, cancel, and delete state transitions and never drops PENDING rows', async () => {
    const k = '550e8400-e29b-41d4-a716-446655443010';
    const lockById = jest
      .fn()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ ...BASE_ROW, status: OutboxEventStatus.PUBLISHED })
      .mockResolvedValueOnce({ ...BASE_ROW, status: OutboxEventStatus.FAILED })
      .mockResolvedValueOnce({ ...BASE_ROW, status: OutboxEventStatus.PENDING });
    const deleteNonPendingById = jest.fn();

    const moduleRef = await createJobsTestHarness({
      readRepo: {},
      writeRepo: { lockById, deleteNonPendingById },
    });
    const orchestrator = moduleRef.get(SuperadminJobsOrchestratorService);

    await expect(orchestrator.retryJob(JOBS_SEED_IDS.JOB_PENDING_BILLING_ID, k)).rejects.toThrow(
      SuperadminJobNotFoundException,
    );
    await expect(orchestrator.retryJob(JOBS_SEED_IDS.JOB_PUBLISHED_EMAIL_ID, k)).rejects.toThrow(
      SuperadminJobInvalidStateException,
    );
    await expect(orchestrator.cancelJob(JOBS_SEED_IDS.JOB_FAILED_WEBHOOK_ID, k)).rejects.toThrow(
      SuperadminJobInvalidStateException,
    );
    await expect(orchestrator.deleteJob(JOBS_SEED_IDS.JOB_PENDING_BILLING_ID, k)).rejects.toThrow(
      SuperadminJobInvalidStateException,
    );
    expect(deleteNonPendingById).not.toHaveBeenCalled();
  });
});
