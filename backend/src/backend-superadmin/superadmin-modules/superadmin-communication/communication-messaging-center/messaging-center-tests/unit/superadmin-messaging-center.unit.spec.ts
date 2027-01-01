// RESPONSIBILITY: Unit tests for messaging-center domain helpers, mappers, RAG markdown, and truthful QUEUED orchestration.
// FLOW: Jest --runInBand -> verifies recipient resolution, date parsing, zero PII leakage, and QUEUED status.

import { HttpStatus } from '@nestjs/common';

import {
  escapeLikePattern,
  parseDateFilterBound,
  resolveServerRecipient,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-domain/superadmin-messaging-center.domain';
import { SuperadminMessageInvalidPayloadException } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-exceptions/superadmin-messaging-center.exceptions';
import { mapMessagesToRag } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-mappers/superadmin-messaging-center-rag.mapper';
import {
  mapMessageDomainToWire,
  mapMessageRowToWire,
  mapMessagingTenantToWire,
  mapRawMessageToDomain,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-mappers/superadmin-messaging-center.mapper';
import { createMessagingTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-tests/harness/superadmin-messaging-center.harness';

import type { RawPlatformMessageRow } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-types/superadmin-messaging-center.types';

const SAMPLE_ROW: RawPlatformMessageRow = {
  id: '11111111-1111-4111-8111-111111111601',
  gym_id: '22222222-2222-4222-8222-222222221601',
  tenant_name: 'Iron Peak Gym',
  channel: 'EMAIL',
  subject: 'Plan Renewal',
  body: 'Your subscription renews soon.',
  status: 'QUEUED',
  sent_at: null,
  scheduled_at: null,
  created_at: new Date('2026-12-23T10:00:00.000Z'),
};

describe('communication-messaging-center domain & mappers', () => {
  it('escapes LIKE wildcards, parses UTC date bounds, and resolves server recipients safely', () => {
    expect(escapeLikePattern('100%_a\\b')).toBe('100\\%\\_a\\\\b');
    expect(parseDateFilterBound('2026-12-01', false)?.toISOString()).toBe(
      '2026-12-01T00:00:00.000Z',
    );
    expect(parseDateFilterBound('2026-12-01', true)?.toISOString()).toBe(
      '2026-12-01T23:59:59.999Z',
    );
    expect(() => parseDateFilterBound('invalid-date')).toThrow(
      SuperadminMessageInvalidPayloadException,
    );

    const gym = {
      id: '22222222-2222-4222-8222-222222221601',
      gym_name: 'Iron Peak',
      owner_email: 'OWNER@Gym.COM ',
      phone: '9876543210',
    };
    expect(resolveServerRecipient(gym, 'EMAIL')).toBe('owner@gym.com');
    expect(resolveServerRecipient(gym, 'SMS')).toBe('9876543210');
    expect(resolveServerRecipient(gym, 'IN_APP')).toBe(gym.id);
    expect(() => resolveServerRecipient({ ...gym, phone: '   ' }, 'WHATSAPP')).toThrow(
      SuperadminMessageInvalidPayloadException,
    );
  });

  it('separates pure domain model from wire DTO and excludes recipient PII from wire and RAG output', () => {
    const domain = mapRawMessageToDomain(SAMPLE_ROW);
    expect(domain.createdAt).toBeInstanceOf(Date);
    const wire = mapMessageDomainToWire(domain);
    expect(wire).toEqual(mapMessageRowToWire(SAMPLE_ROW));
    expect('recipient' in wire).toBe(false);
    expect(wire.status).toBe('QUEUED');
    expect(wire.sentAt).toBeNull();

    const tenant = mapMessagingTenantToWire({
      id: '22222222-2222-4222-8222-222222221601',
      gym_name: 'Iron Peak',
      plan_label: 'PRO',
    });
    expect(tenant).toEqual({
      id: '22222222-2222-4222-8222-222222221601',
      name: 'Iron Peak',
      plan: 'PRO',
    });

    const rag = mapMessagesToRag([wire]);
    expect(rag).toContain('Iron Peak Gym');
    expect(rag).toContain('QUEUED');
    expect(mapMessagesToRag([])).toContain('No messages matched');
  });

  it('queues message truthfully as 201 Created QUEUED via orchestrator', async () => {
    const h = createMessagingTestHarness();
    h.writeRepo.queueMessage.mockResolvedValueOnce(SAMPLE_ROW);
    const res = await h.orchestrator.queueMessage(
      '44444444-4444-4444-8444-444444441601',
      {
        tenantId: SAMPLE_ROW.gym_id,
        tenantName: 'Iron Peak Gym',
        channel: 'EMAIL',
        subject: 'Plan Renewal',
        body: 'Your subscription renews soon.',
      },
      '55555555-5555-4555-8555-555555551601',
    );
    expect(res.statusCode).toBe(HttpStatus.CREATED);
    expect(res.body.data.status).toBe('QUEUED');
    expect(res.body.data.sentAt).toBeNull();
    expect(res.body.message).toContain('queued');
  });
});
