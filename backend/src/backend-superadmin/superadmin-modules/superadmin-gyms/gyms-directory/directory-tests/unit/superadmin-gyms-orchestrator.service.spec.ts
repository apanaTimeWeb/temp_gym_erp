// RESPONSIBILITY: Unit tests for gyms-directory covering PII encryption, duplicate check, Rule 39 transitions, and RAG redaction (Rule 101).
// FLOW: Isolated harness -> SuperadminGymsOrchestratorService & RAG mapper -> verifies invariants.

import { HttpStatus } from '@nestjs/common';

import { TenantDbLifecycleStatus } from '@/core/constants/auth.roles.constants';

import {
  SuperadminGymDuplicateException,
  SuperadminGymInvalidTransitionException,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-exceptions/superadmin-gyms-directory.exceptions';
import { mapSuperadminGymsToRag } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-mappers/superadmin-gym-rag.mapper';
import { SuperadminGymsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-services/superadmin-gyms-orchestrator.service';
import { createGymsDirectoryTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-tests/harness/gyms-directory.harness';
import { buildGymDomainSeed } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-tests/harness/gyms-directory.seed';

describe('SuperadminGymsOrchestratorService', () => {
  it('encrypts Aadhaar PII, writes lifecycle event + outbox, and returns 201 envelope without ciphertext', async () => {
    const encrypt = jest.fn().mockReturnValue('v1:iv:tag:cipher');
    const createGym = jest.fn().mockResolvedValue(buildGymDomainSeed());
    const appendLifecycleEvent = jest.fn().mockResolvedValue(undefined);
    const recordEventAndAudit = jest.fn().mockResolvedValue(undefined);

    const moduleRef = await createGymsDirectoryTestHarness({
      readRepo: { existsByUniqueIdentifiers: jest.fn().mockResolvedValue(false) },
      writeRepo: { createGym, appendLifecycleEvent, recordEventAndAudit },
      encryption: { encrypt },
    });
    const service = moduleRef.get(SuperadminGymsOrchestratorService);

    const result = await service.createGym(
      {
        gymName: 'Iron Temple',
        ownerName: 'Aarav Mehta',
        adminEmail: 'OWNER@IronTemple.IN',
        phone: '9876543210',
        aadharNumber: '123456789012',
      },
      '550e8400-e29b-41d4-a716-446655440501',
    );

    expect(result.statusCode).toBe(HttpStatus.CREATED);
    expect(encrypt).toHaveBeenCalledWith('123456789012');
    expect(createGym).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({
        dbName: 'tenant_iron_temple',
        aadhaarEncrypted: 'v1:iv:tag:cipher',
        ownerEmail: 'owner@irontemple.in',
      }),
    );
    expect(appendLifecycleEvent).toHaveBeenCalledTimes(1);
    expect(recordEventAndAudit).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(result.body.data)).not.toContain('v1:iv:tag:cipher');
  });

  it('rejects duplicate slug/db_name with 409 Conflict', async () => {
    const moduleRef = await createGymsDirectoryTestHarness({
      readRepo: { existsByUniqueIdentifiers: jest.fn().mockResolvedValue(true) },
      writeRepo: {},
    });
    const service = moduleRef.get(SuperadminGymsOrchestratorService);

    await expect(
      service.createGym(
        { gymName: 'Iron Temple', ownerName: 'Aarav', adminEmail: 'a@b.com', phone: '9876543210' },
        '550e8400-e29b-41d4-a716-446655440502',
      ),
    ).rejects.toThrow(SuperadminGymDuplicateException);
  });

  it('enforces Rule 39 provisioning state machine transitions and rejects invalid jumps', async () => {
    const seed = buildGymDomainSeed(TenantDbLifecycleStatus.REQUESTED);
    const updateGymFields = jest
      .fn()
      .mockResolvedValue(buildGymDomainSeed(TenantDbLifecycleStatus.PROVISIONING));
    const moduleRef = await createGymsDirectoryTestHarness({
      readRepo: { findActiveById: jest.fn().mockResolvedValue(seed) },
      writeRepo: {
        updateGymFields,
        appendLifecycleEvent: jest.fn().mockResolvedValue(undefined),
        recordEventAndAudit: jest.fn().mockResolvedValue(undefined),
      },
    });
    const service = moduleRef.get(SuperadminGymsOrchestratorService);

    await expect(
      service.transitionProvisioning({
        gymId: seed.id,
        targetStatus: TenantDbLifecycleStatus.ACTIVE,
      }),
    ).rejects.toThrow(SuperadminGymInvalidTransitionException);

    const ok = await service.transitionProvisioning({
      gymId: seed.id,
      targetStatus: TenantDbLifecycleStatus.PROVISIONING,
    });
    expect(ok.provisioningStatus).toBe(TenantDbLifecycleStatus.PROVISIONING);
  });

  it('redacts owner email and phone in RAG markdown output', () => {
    const md = mapSuperadminGymsToRag({
      gymName: 'Iron Temple',
      code: 'GYM-01',
      status: 'TRIAL',
      provisioningStatus: TenantDbLifecycleStatus.REQUESTED,
      plan: 'TRIAL',
      memberCount: 120,
      ownerEmail: 'secret@example.com',
      phone: '9876543210',
    });
    expect(md).toContain('Iron Temple');
    expect(md).not.toContain('secret@example.com');
    expect(md).not.toContain('9876543210');
  });
});
