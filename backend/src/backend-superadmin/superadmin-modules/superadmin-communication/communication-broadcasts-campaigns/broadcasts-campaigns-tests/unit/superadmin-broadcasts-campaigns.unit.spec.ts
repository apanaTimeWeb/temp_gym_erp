// RESPONSIBILITY: Unit tests for broadcast domain rules, mappers, RAG markdown, and service flows.
// FLOW: Jest --runInBand -> verifies truthful PENDING mapping, PII-free tenant picker, delete data:{}, and schedule validation.

import { HttpStatus } from '@nestjs/common';

import {
  computeTotalRecipients,
  escapeLikePattern,
  mapDbBroadcastStatusToWire,
  mapDbDeliveryStatusToWire,
  normalizeOptionalIsoInput,
  parseTargetGymIds,
  resolveScheduledAtForWrite,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-domain/superadmin-broadcasts-campaigns.domain';
import { SuperadminBroadcastInvalidPayloadException } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-exceptions/superadmin-broadcasts-campaigns.exceptions';
import { SuperadminBroadcastsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-repositories/superadmin-broadcasts-write.repository';
import {
  mapBroadcastTenantToWire,
  mapDeliveryResultToWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-mappers/superadmin-broadcasts-campaigns-delivery.mapper';
import { mapBroadcastsToRag } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-mappers/superadmin-broadcasts-campaigns-rag.mapper';
import {
  mapBroadcastDomainToWire,
  mapBroadcastRowToWire,
  mapRawBroadcastToDomain,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-mappers/superadmin-broadcasts-campaigns.mapper';
import { createBroadcastsTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-tests/harness/superadmin-broadcasts-campaigns.harness';

import type { RawBroadcastRow } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-types/superadmin-broadcasts-campaigns.types';

const SAMPLE_ROW: RawBroadcastRow = {
  id: '11111111-1111-4111-8111-111111111501',
  title: 'Maintenance Notice',
  body: 'Platform maintenance begins at 02:00 UTC.',
  channel: 'IN_APP',
  status: 'SENDING',
  audience: 'ALL_TENANTS',
  target_gym_ids: [],
  scheduled_at: new Date('2026-12-30T02:00:00.000Z'),
  sent_at: null,
  delivered_count: '2',
  failed_count: '1',
  active_gyms_count: '6',
  created_at: new Date('2026-12-20T00:00:00.000Z'),
  updated_at: new Date('2026-12-20T00:00:00.000Z'),
};

describe('communication-broadcasts-campaigns domain & mappers', () => {
  it('maps statuses truthfully, deduplicates targetGymIds, escapes LIKE, and enforces schedule timestamp', () => {
    expect(mapDbBroadcastStatusToWire('SENDING')).toBe('SCHEDULED');
    expect(mapDbBroadcastStatusToWire('FAILED')).toBe('DRAFT');
    expect(mapDbBroadcastStatusToWire('SENT')).toBe('SENT');
    expect(mapDbDeliveryStatusToWire('SENT')).toBe('PENDING');
    expect(mapDbDeliveryStatusToWire('DELIVERED')).toBe('DELIVERED');
    expect(mapDbDeliveryStatusToWire('FAILED')).toBe('FAILED');
    expect(parseTargetGymIds(['a', ' a ', '', 42, 'b'])).toEqual(['a', 'b']);
    expect(escapeLikePattern('50%_off\\x')).toBe('50\\%\\_off\\\\x');
    expect(normalizeOptionalIsoInput('   ')).toBeUndefined();
    expect(normalizeOptionalIsoInput(null)).toBeNull();
    expect(computeTotalRecipients([], 6)).toBe(6);
    expect(computeTotalRecipients(['g1', 'g2'], 6)).toBe(2);
    expect(() => resolveScheduledAtForWrite('SCHEDULED', undefined)).toThrow(
      SuperadminBroadcastInvalidPayloadException,
    );
  });

  it('produces PII-free tenant picker items, domain separation, truthful PENDING delivery results, and RAG markdown', () => {
    const domain = mapRawBroadcastToDomain(SAMPLE_ROW);
    expect(domain.channel).toBe('IN_APP');
    expect(domain.scheduledAt).toBeInstanceOf(Date);
    const wire = mapBroadcastDomainToWire(domain);
    expect(wire).toEqual(mapBroadcastRowToWire(SAMPLE_ROW));
    expect(wire.status).toBe('SCHEDULED');
    expect(wire.totalRecipients).toBe(6);
    expect(wire.deliveredCount).toBe(2);
    expect(wire.failedCount).toBe(1);

    const tenant = mapBroadcastTenantToWire({
      id: '22222222-2222-4222-8222-222222222501',
      gym_name: 'Iron Peak',
      plan_label: 'PRO',
    });
    expect(tenant).toEqual({
      id: '22222222-2222-4222-8222-222222222501',
      name: 'Iron Peak',
      plan: 'PRO',
    });
    expect('phone' in tenant).toBe(false);
    expect('ownerName' in tenant).toBe(false);

    const delivery = mapDeliveryResultToWire(SAMPLE_ROW, {
      id: '33333333-3333-4333-8333-333333333501',
      broadcast_id: SAMPLE_ROW.id,
      gym_id: tenant.id,
      delivery_status: 'PENDING',
      sent_at: null,
      created_at: new Date('2026-12-20T00:00:00.000Z'),
    });
    expect(delivery.deliveryStatus).toBe('PENDING');
    expect(delivery.deliveredAt).toBeNull();

    expect(mapBroadcastsToRag([wire])).toContain('Maintenance Notice');
    expect(mapBroadcastsToRag([])).toContain('No broadcasts matched');
  });

  it('returns data: {} on deleteBroadcast and honest queued message on queueRecipientDelivery', async () => {
    const h = createBroadcastsTestHarness();
    h.lifecycleRepo.softDelete.mockResolvedValueOnce(undefined);
    const deleted = await h.orchestrator.deleteBroadcast(
      '44444444-4444-4444-8444-444444444501',
      SAMPLE_ROW.id,
      '55555555-5555-4555-8555-555555555501',
    );
    expect(deleted.statusCode).toBe(HttpStatus.OK);
    expect(deleted.body.data).toEqual({});

    h.deliveryRepo.queueDelivery.mockResolvedValueOnce({
      broadcast: SAMPLE_ROW,
      delivery: {
        id: '33333333-3333-4333-8333-333333333501',
        broadcast_id: SAMPLE_ROW.id,
        gym_id: '22222222-2222-4222-8222-222222222501',
        delivery_status: 'PENDING',
        sent_at: null,
        created_at: new Date('2026-12-20T00:00:00.000Z'),
      },
      alreadyQueued: false,
    });
    const queued = await h.orchestrator.queueRecipientDelivery(
      '44444444-4444-4444-8444-444444444501',
      SAMPLE_ROW.id,
      '22222222-2222-4222-8222-222222222501',
      '55555555-5555-4555-8555-555555555502',
    );
    expect(queued.body.data.deliveryStatus).toBe('PENDING');
    expect(queued.body.message).toContain('queued');
  });

  it('rejects empty PATCH, skips no-op outbox events, and allows renaming a past-scheduled broadcast', async () => {
    const repo = new SuperadminBroadcastsWriteRepository();
    const meta = {
      actorId: '44444444-4444-4444-8444-444444444501',
      correlationId: '55555555-5555-4555-8555-555555555509',
      ipAddress: null,
    };
    const emptyManager = { query: jest.fn() };
    await expect(
      repo.update(emptyManager as never, SAMPLE_ROW.id, {}, meta),
    ).rejects.toThrow(SuperadminBroadcastInvalidPayloadException);
    expect(emptyManager.query).not.toHaveBeenCalled();

    const lockedPast = {
      id: SAMPLE_ROW.id,
      title: 'Maintenance Notice',
      body: 'Platform maintenance begins at 02:00 UTC.',
      channel: 'IN_APP',
      status: 'SCHEDULED',
      audience: 'ALL_TENANTS',
      target_gym_ids: [],
      scheduled_at: new Date('2020-01-01T00:00:00.000Z'),
      sent_at: null,
    };
    const noopManager = {
      query: jest
        .fn()
        .mockResolvedValueOnce([lockedPast])
        .mockResolvedValueOnce([SAMPLE_ROW]),
    };
    await repo.update(noopManager as never, SAMPLE_ROW.id, { title: 'Maintenance Notice' }, meta);
    expect(noopManager.query).toHaveBeenCalledTimes(2);

    const renameManager = {
      query: jest
        .fn()
        .mockResolvedValueOnce([lockedPast])
        .mockResolvedValueOnce(undefined)
        .mockResolvedValueOnce(undefined)
        .mockResolvedValueOnce(undefined)
        .mockResolvedValueOnce([{ ...SAMPLE_ROW, title: 'Renamed Past Notice' }]),
    };
    const renamed = await repo.update(
      renameManager as never,
      SAMPLE_ROW.id,
      { title: 'Renamed Past Notice' },
      meta,
    );
    expect(renamed.title).toBe('Renamed Past Notice');
  });
});
