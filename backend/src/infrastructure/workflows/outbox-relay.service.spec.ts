// RESPONSIBILITY: Unit tests for OutboxRelayService degraded-mode pause, batchSize bounds, and CAS concurrency (Rules 8A.1, 42).
// FLOW: Fake DataSource + fake RedisStreamPublisherService -> relayPendingEvents() -> asserts status CAS & safe pause.

import { OutboxEventStatus } from '@/core/entities/events-outbox.entity';

import { OutboxRelayService } from '@/infrastructure/workflows/outbox-relay.service';

import type { EventsOutboxEntity } from '@/core/entities/events-outbox.entity';
import type { RedisStreamPublisherService } from '@/infrastructure/redis/redis-stream-publisher.service';
import type { DataSource } from 'typeorm';

function makeRow(overrides: Partial<EventsOutboxEntity> = {}): EventsOutboxEntity {
  return {
    id: '00000000-0000-4000-8000-000000000001',
    eventId: '00000000-0000-4000-8000-000000000002',
    eventName: 'PUBLIC.BOOKING.SUBMITTED',
    eventVersion: 1,
    gymId: null,
    branchId: null,
    aggregateId: '00000000-0000-4000-8000-000000000003',
    correlationId: '00000000-0000-4000-8000-000000000004',
    occurredAt: new Date('2027-01-01T00:00:00.000Z'),
    createdAt: new Date('2027-01-01T00:00:00.000Z'),
    payload: { source: 'landing' },
    status: OutboxEventStatus.PENDING,
    attempts: 0,
    publishedAt: null,
    lastError: null,
    ...overrides,
  };
}

describe('OutboxRelayService', () => {
  it('pauses cleanly without scanning or poisoning rows when Redis Streams is disabled', async () => {
    const publish = jest.fn();
    const publisher = { isEnabled: () => false, publish } as unknown as RedisStreamPublisherService;
    const find = jest.fn();
    const ds = { getRepository: () => ({ find }) } as unknown as DataSource;

    const svc = new OutboxRelayService(publisher);
    const summary = await svc.relayPendingEvents(ds, 50);

    expect(summary).toEqual({ scanned: 0, published: 0, failed: 0 });
    expect(find).not.toHaveBeenCalled();
    expect(publish).not.toHaveBeenCalled();
  });

  it('sanitizes NaN, Infinity, negative, and oversized batchSize values (BUG-0319)', async () => {
    const publisher = {
      isEnabled: () => true,
      publish: jest.fn(),
    } as unknown as RedisStreamPublisherService;
    const find = jest.fn().mockResolvedValue([]);
    const ds = { getRepository: () => ({ find }) } as unknown as DataSource;
    const svc = new OutboxRelayService(publisher);

    await svc.relayPendingEvents(ds, Number.NaN);
    expect(find).toHaveBeenLastCalledWith(expect.objectContaining({ take: 50 }));

    await svc.relayPendingEvents(ds, Number.POSITIVE_INFINITY);
    expect(find).toHaveBeenLastCalledWith(expect.objectContaining({ take: 50 }));

    await svc.relayPendingEvents(ds, -10);
    expect(find).toHaveBeenLastCalledWith(expect.objectContaining({ take: 1 }));

    await svc.relayPendingEvents(ds, 999);
    expect(find).toHaveBeenLastCalledWith(expect.objectContaining({ take: 200 }));
  });

  it('uses conditional status=PENDING CAS and atomic attempts increment on publish and failure (BUG-0318)', async () => {
    const row1 = makeRow();
    const row2 = makeRow({ id: '00000000-0000-4000-8000-000000000011', attempts: 9 });
    const row3 = makeRow({ id: '00000000-0000-4000-8000-000000000012', attempts: 0 });

    const publish = jest
      .fn()
      .mockResolvedValueOnce('1-0')
      .mockRejectedValueOnce(new Error('redis timeout'))
      .mockResolvedValueOnce('2-0');

    const update = jest
      .fn()
      .mockResolvedValueOnce({ affected: 1 })
      .mockResolvedValueOnce({ affected: 1 })
      .mockResolvedValueOnce({ affected: 0 }); // Simulates concurrent worker already marked PUBLISHED

    const ds = {
      getRepository: () => ({
        find: jest.fn().mockResolvedValue([row1, row2, row3]),
        update,
      }),
    } as unknown as DataSource;

    const svc = new OutboxRelayService({
      isEnabled: () => true,
      publish,
    } as unknown as RedisStreamPublisherService);

    const summary = await svc.relayPendingEvents(ds, 10);
    expect(summary).toEqual({ scanned: 3, published: 1, failed: 1 });

    expect(update).toHaveBeenNthCalledWith(
      1,
      { id: row1.id, status: OutboxEventStatus.PENDING },
      expect.objectContaining({ status: OutboxEventStatus.PUBLISHED, lastError: null }),
    );
    expect(update).toHaveBeenNthCalledWith(
      2,
      { id: row2.id, status: OutboxEventStatus.PENDING },
      expect.objectContaining({ status: expect.any(Function), lastError: 'redis timeout' }),
    );
    const statusFn = (update.mock.calls[1]?.[1] as { status: () => string }).status;
    expect(statusFn()).toContain("CASE WHEN attempts + 1 >= 10 THEN 'FAILED' ELSE 'PENDING' END");
    expect(update).toHaveBeenNthCalledWith(
      3,
      { id: row3.id, status: OutboxEventStatus.PENDING },
      expect.objectContaining({ status: OutboxEventStatus.PUBLISHED }),
    );
    const attFn = (update.mock.calls[0]?.[1] as { attempts: () => string }).attempts;
    expect(attFn()).toBe('attempts + 1');
  });
});
