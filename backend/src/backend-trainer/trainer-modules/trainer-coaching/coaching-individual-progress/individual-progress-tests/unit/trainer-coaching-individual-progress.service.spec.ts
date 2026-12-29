// RESPONSIBILITY: Unit tests covering encrypted medical notes, kg<->grams / bps conversions, summary deltas, authorization, and soft-delete (Rules 27, 53, 103).
// FLOW: Jest -> createIndividualProgressHarness() -> QueryService / OrchestratorService.

import { HttpStatus } from '@nestjs/common';

import { TrainerProgressMemberNotAssignedException } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-exceptions/trainer-coaching-individual-progress.exceptions';
import { TrainerProgressOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-services/trainer-coaching-individual-progress-orchestrator.service';
import { TrainerProgressQueryService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-services/trainer-coaching-individual-progress-query.service';
import { createIndividualProgressHarness } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-tests/harness/coaching-individual-progress.harness';
import {
  buildSeedProgressRows,
  HARNESS_PROG_BRANCH_ID,
  HARNESS_PROG_ENTRY_ID,
  HARNESS_PROG_MEMBER_ID,
  HARNESS_PROG_STAFF_ID,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-tests/harness/coaching-individual-progress.seed';

describe('TrainerIndividualProgress Services', () => {
  it('lists paginated entries decrypting notes and computes exact PaginationMeta', async () => {
    const h = await createIndividualProgressHarness();
    const svc = h.moduleRef.get(TrainerProgressQueryService);
    h.readRepo.findTrainerStaffByUserId.mockResolvedValue({ id: HARNESS_PROG_STAFF_ID, full_name: 'Coach Arjun', primary_branch_id: HARNESS_PROG_BRANCH_ID });
    h.readRepo.findAuthorizedMember.mockResolvedValue({ id: HARNESS_PROG_MEMBER_ID, full_name: 'Aarav' });
    h.readRepo.findEntriesForMember.mockResolvedValue({ rows: buildSeedProgressRows(), total: 1 });

    const res = await svc.listEntries(h.actor, HARNESS_PROG_MEMBER_ID, { page: 1, limit: 10, sortBy: 'date', sortDirection: 'desc', format: 'json' });
    expect(res.data.entries[0]?.weightKg).toBe(75.5);
    expect(res.data.entries[0]?.bodyFatPercent).toBe(18.2);
    expect(res.data.entries[0]?.notes).toBe('mild-knee-strain');
    expect(res.meta.totalPages).toBe(1);
  });

  it('computes progress summary weight and BMI deltas accurately', async () => {
    const h = await createIndividualProgressHarness();
    const svc = h.moduleRef.get(TrainerProgressQueryService);
    const latest = buildSeedProgressRows()[0]!;
    const first = { ...latest, recorded_date: '2026-11-01', weight_grams: 80000 };
    h.readRepo.findTrainerStaffByUserId.mockResolvedValue({ id: HARNESS_PROG_STAFF_ID, full_name: 'Coach Arjun', primary_branch_id: HARNESS_PROG_BRANCH_ID });
    h.readRepo.findAuthorizedMember.mockResolvedValue({ id: HARNESS_PROG_MEMBER_ID, full_name: 'Aarav' });
    h.readRepo.findSummaryRows.mockResolvedValue({ total: 2, first, latest });

    const res = await svc.getSummary(h.actor, HARNESS_PROG_MEMBER_ID);
    expect(res.data.totalEntries).toBe(2);
    expect(res.data.weightChangeKg).toBe(-4.5);
    expect(res.data.bmiChange).toBeLessThan(0);
  });

  it('encrypts notes, redacts idempotency payload digest, and stores integer grams/bps on create', async () => {
    const h = await createIndividualProgressHarness();
    const orch = h.moduleRef.get(TrainerProgressOrchestratorService);
    h.readRepo.findTrainerStaffByUserId.mockResolvedValue({ id: HARNESS_PROG_STAFF_ID, full_name: 'Coach Arjun', primary_branch_id: HARNESS_PROG_BRANCH_ID });
    h.readRepo.findAuthorizedMember.mockResolvedValue({ id: HARNESS_PROG_MEMBER_ID, full_name: 'Aarav' });
    h.writeRepo.insertEntry.mockResolvedValue(buildSeedProgressRows()[0]!);

    const created = await orch.createEntry(
      h.actor,
      HARNESS_PROG_MEMBER_ID,
      { date: '2026-12-28', weightKg: 75.5, heightCm: 175, bodyFatPercent: 18.2, notes: 'mild-knee-strain' },
      'k1',
    );
    expect(created.statusCode).toBe(HttpStatus.CREATED);
    expect(h.encryption.encrypt).toHaveBeenCalledWith('mild-knee-strain');
    expect(h.writeRepo.insertEntry).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ weightGrams: 75500, bodyFatBps: 1820, medicalNotesEncrypted: 'enc:mild-knee-strain' }));
    const idemPayload = h.idempotency.executeOnce.mock.calls[0]?.[0]?.payload as { notes?: string };
    expect(idemPayload.notes).not.toBe('mild-knee-strain');
    expect(idemPayload.notes).toHaveLength(64);
  });

  it('blocks unauthorized member access with 403 and soft-deletes returning data: null', async () => {
    const h = await createIndividualProgressHarness();
    const orch = h.moduleRef.get(TrainerProgressOrchestratorService);
    h.readRepo.findTrainerStaffByUserId.mockResolvedValue({ id: HARNESS_PROG_STAFF_ID, full_name: 'Coach Arjun', primary_branch_id: HARNESS_PROG_BRANCH_ID });
    h.readRepo.findAuthorizedMember.mockResolvedValueOnce(null);
    await expect(orch.deleteEntry(h.actor, HARNESS_PROG_MEMBER_ID, HARNESS_PROG_ENTRY_ID, 'k2')).rejects.toThrow(TrainerProgressMemberNotAssignedException);

    h.readRepo.findAuthorizedMember.mockResolvedValueOnce({ id: HARNESS_PROG_MEMBER_ID, full_name: 'Aarav' });
    const del = await orch.deleteEntry(h.actor, HARNESS_PROG_MEMBER_ID, HARNESS_PROG_ENTRY_ID, 'k3');
    expect(del.body.data).toBeNull();
    expect(h.writeRepo.softDeleteEntry).toHaveBeenCalledTimes(1);
  });
});
