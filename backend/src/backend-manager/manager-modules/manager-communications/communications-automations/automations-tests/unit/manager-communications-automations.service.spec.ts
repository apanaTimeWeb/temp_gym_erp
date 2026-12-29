// RESPONSIBILITY: Behavioral unit tests for communications-automations query & orchestrator flows (Rules 39, 41, 101, 106).
// FLOW: Jest -> createCommAutomationsHarness() -> verifies tenant scope, duplicate trigger 409, template check, toggle, and cache bump.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  CommAutomationDuplicateTriggerException,
  CommAutomationInvalidIdException,
  CommAutomationNotFoundException,
  CommAutomationQueryFailedException,
  CommAutomationTemplateNotFoundException,
} from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-exceptions/manager-communications-automations.exceptions';
import {
  CommAutomationChannel,
  CommAutomationType,
} from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-repositories/communication-automation.entity';
import { createCommAutomationsHarness } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-tests/harness/communications-automations.harness';
import {
  buildSeededAutomations,
  HARNESS_ACTOR_ID,
  HARNESS_AUTOMATION_ID,
  HARNESS_BRANCH_ID,
  HARNESS_GYM_ID,
  HARNESS_TEMPLATE_ID,
} from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-tests/harness/communications-automations.seed';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const ACTOR: AuthenticatedActor = {
  userId: HARNESS_ACTOR_ID,
  role: UserRole.MANAGER,
  deviceSessionId: '88888888-8888-4888-8888-888888888888',
  permVersion: 1,
};

const IDEM_KEY = '55555555-5555-4555-8555-555555555555';

describe('ManagerCommAutomations', () => {
  it('lists paginated automation rules returning CommAutomation[] scoped to JWT gymId and branchId', async () => {
    const h = await createCommAutomationsHarness();
    const seeded = buildSeededAutomations();
    h.readRepo.findPaginated.mockResolvedValue({ entities: seeded, total: 1 });

    const res = await h.queryService.findAllAutomations({ page: 1, limit: 50, format: 'json' });
    expect(h.readRepo.findPaginated).toHaveBeenCalledWith(
      expect.objectContaining({ gymId: HARNESS_GYM_ID, branchId: HARNESS_BRANCH_ID, page: 1, limit: 50 }),
    );
    expect(res.data).toHaveLength(1);
    expect(res.data[0]?.type).toBe(CommAutomationType.BIRTHDAY);
    expect(res.data[0]?.enabled).toBe(true);
    expect(res.meta).toEqual({ total: 1, page: 1, limit: 50, totalPages: 1, hasNextPage: false, hasPrevPage: false });
  });

  it('rejects invalid UUID and surfaces real DB failures instead of empty arrays', async () => {
    const h = await createCommAutomationsHarness();
    await expect(h.queryService.findAutomationByIdOrThrow('not-a-uuid')).rejects.toThrow(CommAutomationInvalidIdException);

    h.readRepo.findPaginated.mockRejectedValue(new Error('PG connection reset'));
    await expect(h.queryService.findAllAutomations({ page: 1, limit: 10, format: 'json' })).rejects.toThrow(
      CommAutomationQueryFailedException,
    );
  });

  it('throws CommAutomationNotFoundException when rule is absent in caller branch', async () => {
    const h = await createCommAutomationsHarness();
    h.readRepo.findById.mockResolvedValue(null);
    await expect(h.queryService.findAutomationByIdOrThrow(HARNESS_AUTOMATION_ID)).rejects.toThrow(
      CommAutomationNotFoundException,
    );
  });

  it('creates rule atomically, verifies template ownership, and maps PG 23505 to 409', async () => {
    const h = await createCommAutomationsHarness();
    const [seeded] = buildSeededAutomations();
    h.readRepo.doesTemplateExistInScope.mockResolvedValueOnce(false);
    await expect(
      h.orchestrator.createAutomation(
        ACTOR,
        {
          type: CommAutomationType.BIRTHDAY,
          title: 'Birthday Wishes',
          description: 'Send wishes',
          enabled: true,
          channel: CommAutomationChannel.WHATSAPP,
          messageTemplate: 'Happy Birthday {name}!',
          sendTime: '09:00',
          templateId: HARNESS_TEMPLATE_ID,
        },
        IDEM_KEY,
      ),
    ).rejects.toThrow(CommAutomationTemplateNotFoundException);

    h.readRepo.doesTemplateExistInScope.mockResolvedValueOnce(true);
    h.writeRepo.insertAutomation.mockRejectedValueOnce({ code: '23505' });
    await expect(
      h.orchestrator.createAutomation(
        ACTOR,
        {
          type: CommAutomationType.BIRTHDAY,
          title: 'Birthday Wishes',
          description: 'Send wishes',
          enabled: true,
          channel: CommAutomationChannel.WHATSAPP,
          messageTemplate: 'Happy Birthday {name}!',
          sendTime: '09:00',
          templateId: HARNESS_TEMPLATE_ID,
        },
        IDEM_KEY,
      ),
    ).rejects.toThrow(CommAutomationDuplicateTriggerException);

    h.readRepo.doesTemplateExistInScope.mockResolvedValueOnce(true);
    h.writeRepo.insertAutomation.mockResolvedValueOnce(HARNESS_AUTOMATION_ID);
    h.readRepo.findById.mockResolvedValueOnce(seeded!);
    const res = await h.orchestrator.createAutomation(
      ACTOR,
      {
        type: CommAutomationType.BIRTHDAY,
        title: 'Birthday Wishes',
        description: 'Send wishes',
        enabled: true,
        channel: CommAutomationChannel.WHATSAPP,
        messageTemplate: 'Happy Birthday {name}!',
        sendTime: '09:00',
        templateId: HARNESS_TEMPLATE_ID,
      },
      IDEM_KEY,
    );
    expect(res.statusCode).toBe(HttpStatus.CREATED);
    expect(h.writeRepo.recordEventAndAudit).toHaveBeenCalled();
    expect(h.redisCache.set).toHaveBeenCalled();
  });

  it('toggles enabled=false safely without treating false as missing and bumps cache afterCommit', async () => {
    const h = await createCommAutomationsHarness();
    const [seeded] = buildSeededAutomations();
    const disabled = { ...seeded!, isEnabled: false };

    h.writeRepo.lockActiveById.mockResolvedValueOnce(seeded!);
    h.writeRepo.updateAutomationById.mockResolvedValueOnce(1);
    h.readRepo.findById.mockResolvedValueOnce(disabled);

    const res = await h.orchestrator.updateAutomation(ACTOR, HARNESS_AUTOMATION_ID, { enabled: false }, IDEM_KEY);
    expect(res.statusCode).toBe(HttpStatus.OK);
    expect(res.body.data.enabled).toBe(false);
    expect(h.writeRepo.updateAutomationById).toHaveBeenCalledWith(
      expect.anything(),
      HARNESS_GYM_ID,
      HARNESS_BRANCH_ID,
      HARNESS_AUTOMATION_ID,
      expect.objectContaining({ isEnabled: false }),
    );
    expect(h.redisCache.set).toHaveBeenCalled();
  });

  it('returns 404 when updating or deleting a missing rule and 409 on duplicate update trigger', async () => {
    const h = await createCommAutomationsHarness();
    const [seeded] = buildSeededAutomations();

    h.writeRepo.lockActiveById.mockResolvedValueOnce(null);
    await expect(
      h.orchestrator.updateAutomation(ACTOR, HARNESS_AUTOMATION_ID, { enabled: false }, IDEM_KEY),
    ).rejects.toThrow(CommAutomationNotFoundException);

    h.writeRepo.lockActiveById.mockResolvedValueOnce(seeded!);
    h.writeRepo.updateAutomationById.mockRejectedValueOnce({ driverError: { code: '23505' } });
    await expect(
      h.orchestrator.updateAutomation(ACTOR, HARNESS_AUTOMATION_ID, { type: CommAutomationType.ANNIVERSARY }, IDEM_KEY),
    ).rejects.toThrow(CommAutomationDuplicateTriggerException);

    h.writeRepo.lockActiveById.mockResolvedValueOnce(null);
    await expect(
      h.orchestrator.deleteAutomation(ACTOR, HARNESS_AUTOMATION_ID, IDEM_KEY),
    ).rejects.toThrow(CommAutomationNotFoundException);

    h.writeRepo.lockActiveById.mockResolvedValueOnce(seeded!);
    h.writeRepo.softDeleteById.mockResolvedValueOnce(1);
    const delRes = await h.orchestrator.deleteAutomation(ACTOR, HARNESS_AUTOMATION_ID, IDEM_KEY);
    expect(delRes.statusCode).toBe(HttpStatus.OK);
    expect(delRes.body.data).toEqual({ id: HARNESS_AUTOMATION_ID });
    expect(h.writeRepo.recordEventAndAudit).toHaveBeenCalled();
    expect(h.redisCache.set).toHaveBeenCalled();
  });
});
