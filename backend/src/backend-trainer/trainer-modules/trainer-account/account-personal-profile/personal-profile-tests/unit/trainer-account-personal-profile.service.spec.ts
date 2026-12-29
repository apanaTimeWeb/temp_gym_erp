// RESPONSIBILITY: Behavioral unit tests covering tenant isolation, payout masking, masked-echo preservation, idempotency PII hashing, and validation (Rule 101).
// FLOW: Jest -> Harness -> QueryService & Orchestrator -> assert real observable outcomes.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  TrainerAccountPersonalProfileInvalidIfscException,
  TrainerAccountPersonalProfileInvalidPhoneException,
  TrainerAccountPersonalProfileNotFoundException,
} from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-exceptions/trainer-account-personal-profile.exceptions';
import { createTrainerPersonalProfileTestHarness } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-tests/harness/trainer-account-personal-profile.harness';
import {
  HARNESS_IDS,
  seedTrainerPersonalProfileHarnessData,
} from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-tests/harness/trainer-account-personal-profile.seed';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const TRAINER_ACTOR: AuthenticatedActor = {
  userId: HARNESS_IDS.USER_A,
  role: UserRole.TRAINER,
  deviceSessionId: 'session-1',
  permVersion: 1,
};

describe('TrainerAccountPersonalProfile Services', () => {
  it('returns trainer profile with masked bank account and UPI and zero gymId/branchId leakage', async () => {
    const harness = await createTrainerPersonalProfileTestHarness();
    const { masterIdentity, profileRow } = seedTrainerPersonalProfileHarnessData();
    harness.readRepo.findActiveMasterIdentity.mockResolvedValue(masterIdentity);
    harness.readRepo.findByUserIdOrThrow.mockResolvedValue(profileRow);

    const dto = await harness.queryService.findProfileByActor(TRAINER_ACTOR);

    expect(dto.id).toBe(HARNESS_IDS.STAFF_A);
    expect(dto.role).toBe(UserRole.TRAINER);
    expect(dto.accountNumber).toBe('**********7890');
    expect(dto.upiId).toBe('mi***@oksbi');
    expect(dto.bankDetails?.accountNumber).toBe('**********7890');
    expect(dto.bankDetails?.upiId).toBe('mi***@oksbi');
    expect(dto).not.toHaveProperty('gymId');
    expect(dto).not.toHaveProperty('branchId');
    expect(harness.readRepo.findByUserIdOrThrow).toHaveBeenCalledWith(
      expect.anything(),
      HARNESS_IDS.USER_A,
      HARNESS_IDS.GYM_A,
      HARNESS_IDS.BRANCH_A,
    );
  });

  it('rejects access with 404 when active MASTER_DB trainer membership is missing (cross-tenant denial)', async () => {
    const harness = await createTrainerPersonalProfileTestHarness();
    harness.readRepo.findActiveMasterIdentity.mockResolvedValue(null);

    await expect(harness.queryService.findProfileByActor(TRAINER_ACTOR)).rejects.toBeInstanceOf(
      TrainerAccountPersonalProfileNotFoundException,
    );
    expect(harness.readRepo.findByUserIdOrThrow).not.toHaveBeenCalled();
  });

  it('digests accountNumber and upiId before IdempotencyService persistence and preserves ciphertext on masked echo', async () => {
    const harness = await createTrainerPersonalProfileTestHarness();
    const { masterIdentity, profileRow } = seedTrainerPersonalProfileHarnessData();
    harness.readRepo.findActiveMasterIdentity.mockResolvedValue(masterIdentity);
    harness.readRepo.findByUserIdOrThrow.mockResolvedValue(profileRow);
    harness.writeRepo.lockStaffRowOrThrow.mockResolvedValue({
      id: profileRow.staff_id,
      primary_branch_id: profileRow.primary_branch_id,
      branch_id: profileRow.branch_id,
      full_name: profileRow.full_name,
      phone: profileRow.phone,
      bank_name: profileRow.bank_name,
      ifsc_code: profileRow.ifsc_code,
      bank_account_encrypted: profileRow.bank_account_encrypted,
      upi_id_encrypted: profileRow.upi_id_encrypted,
    });

    const res = await harness.orchestrator.updateProfile(
      TRAINER_ACTOR,
      {
        name: 'Updated Trainer',
        accountNumber: '**********7890',
        upiId: 'mi***@oksbi',
      },
      '123e4567-e89b-42d3-a456-426614174000',
    );

    expect(res.statusCode).toBe(HttpStatus.OK);
    const idempotencyCall = harness.idempotency.executeOnce.mock.calls[0]?.[0];
    const hashedPayload = idempotencyCall?.payload as Record<string, unknown>;
    expect(String(hashedPayload.accountNumber)).toMatch(/^sha256:/);
    expect(String(hashedPayload.upiId)).toMatch(/^sha256:/);
    expect(harness.encryption.encrypt).not.toHaveBeenCalled();
    const writeCall = harness.writeRepo.applyProfileUpdate.mock.calls[0]?.[3];
    expect(writeCall?.bankAccountEncrypted).toBe(profileRow.bank_account_encrypted);
    expect(writeCall?.upiIdEncrypted).toBe(profileRow.upi_id_encrypted);
    expect(writeCall?.bankAccountUpdated).toBe(false);
    expect(writeCall?.upiIdUpdated).toBe(false);
  });

  it('encrypts new unmasked payout values via AES-256-GCM on update', async () => {
    const harness = await createTrainerPersonalProfileTestHarness();
    const { masterIdentity, profileRow } = seedTrainerPersonalProfileHarnessData();
    harness.readRepo.findActiveMasterIdentity.mockResolvedValue(masterIdentity);
    harness.readRepo.findByUserIdOrThrow.mockResolvedValue(profileRow);
    harness.writeRepo.lockStaffRowOrThrow.mockResolvedValue({
      id: profileRow.staff_id,
      primary_branch_id: profileRow.primary_branch_id,
      branch_id: profileRow.branch_id,
      full_name: profileRow.full_name,
      phone: profileRow.phone,
      bank_name: profileRow.bank_name,
      ifsc_code: profileRow.ifsc_code,
      bank_account_encrypted: profileRow.bank_account_encrypted,
      upi_id_encrypted: profileRow.upi_id_encrypted,
    });

    await harness.orchestrator.updateProfile(
      TRAINER_ACTOR,
      { accountNumber: '999900001234', upiId: 'coach@okhdfc' },
      '123e4567-e89b-42d3-a456-426614174000',
    );

    expect(harness.encryption.encrypt).toHaveBeenCalledWith('999900001234');
    expect(harness.encryption.encrypt).toHaveBeenCalledWith('coach@okhdfc');
    const writeCall = harness.writeRepo.applyProfileUpdate.mock.calls[0]?.[3];
    expect(writeCall?.bankAccountEncrypted).toBe('enc:999900001234');
    expect(writeCall?.upiIdEncrypted).toBe('enc:coach@okhdfc');
    expect(writeCall?.bankAccountUpdated).toBe(true);
    expect(writeCall?.upiIdUpdated).toBe(true);
  });

  it('rejects phone values exceeding varchar(20) stored length or shorter than 7 digits', async () => {
    const harness = await createTrainerPersonalProfileTestHarness();
    const { masterIdentity, profileRow } = seedTrainerPersonalProfileHarnessData();
    harness.readRepo.findActiveMasterIdentity.mockResolvedValue(masterIdentity);
    harness.readRepo.findByUserIdOrThrow.mockResolvedValue(profileRow);
    harness.writeRepo.lockStaffRowOrThrow.mockResolvedValue({
      id: profileRow.staff_id,
      primary_branch_id: profileRow.primary_branch_id,
      branch_id: profileRow.branch_id,
      full_name: profileRow.full_name,
      phone: profileRow.phone,
      bank_name: profileRow.bank_name,
      ifsc_code: profileRow.ifsc_code,
      bank_account_encrypted: profileRow.bank_account_encrypted,
      upi_id_encrypted: profileRow.upi_id_encrypted,
    });

    await expect(
      harness.orchestrator.updateProfile(
        TRAINER_ACTOR,
        { phone: '123' },
        '123e4567-e89b-42d3-a456-426614174000',
      ),
    ).rejects.toBeInstanceOf(TrainerAccountPersonalProfileInvalidPhoneException);

    await expect(
      harness.orchestrator.updateProfile(
        TRAINER_ACTOR,
        { ifscCode: '!!' },
        '123e4567-e89b-42d3-a456-426614174000',
      ),
    ).rejects.toBeInstanceOf(TrainerAccountPersonalProfileInvalidIfscException);

    await expect(
      harness.orchestrator.updateProfile(
        TRAINER_ACTOR,
        { phone: '+91 98765432109876543210' },
        '123e4567-e89b-42d3-a456-426614174000',
      ),
    ).rejects.toBeInstanceOf(TrainerAccountPersonalProfileInvalidPhoneException);
  });

  it('clears stored payout ciphertexts when empty or whitespace payout values are submitted', async () => {
    const harness = await createTrainerPersonalProfileTestHarness();
    const { masterIdentity, profileRow } = seedTrainerPersonalProfileHarnessData();
    harness.readRepo.findActiveMasterIdentity.mockResolvedValue(masterIdentity);
    harness.readRepo.findByUserIdOrThrow.mockResolvedValue(profileRow);
    harness.writeRepo.lockStaffRowOrThrow.mockResolvedValue({
      id: profileRow.staff_id,
      primary_branch_id: profileRow.primary_branch_id,
      branch_id: profileRow.branch_id,
      full_name: profileRow.full_name,
      phone: profileRow.phone,
      bank_name: profileRow.bank_name,
      ifsc_code: profileRow.ifsc_code,
      bank_account_encrypted: profileRow.bank_account_encrypted,
      upi_id_encrypted: profileRow.upi_id_encrypted,
    });

    await harness.orchestrator.updateProfile(
      TRAINER_ACTOR,
      { accountNumber: '   ', upiId: '' },
      '123e4567-e89b-42d3-a456-426614174000',
    );

    expect(harness.encryption.encrypt).not.toHaveBeenCalled();
    const writeCall = harness.writeRepo.applyProfileUpdate.mock.calls[0]?.[3];
    expect(writeCall?.bankAccountEncrypted).toBeNull();
    expect(writeCall?.upiIdEncrypted).toBeNull();
    expect(writeCall?.bankAccountUpdated).toBe(true);
    expect(writeCall?.upiIdUpdated).toBe(true);
  });
});
