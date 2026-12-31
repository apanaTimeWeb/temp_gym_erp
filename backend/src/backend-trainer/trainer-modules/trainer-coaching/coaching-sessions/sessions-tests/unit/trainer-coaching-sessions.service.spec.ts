// RESPONSIBILITY: Unit tests covering session listing, creation, overlap conflict, attendance/no-show, soft-cancel, and honest booking-request responses (Rules 27, 103).
// FLOW: Jest -> createSessionsHarness() -> QueryService / OrchestratorService.

import { HttpStatus } from '@nestjs/common';

import { TRAINER_SESSION_EVENTS } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-constants/trainer-coaching-sessions.constants';
import {
  TrainerBookingRequestNotFoundException,
  TrainerSessionInvalidStateException,
  TrainerSessionMemberNotAssignedException,
  TrainerSessionMemberRequiredException,
  TrainerSessionSlotConflictException,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-exceptions/trainer-coaching-sessions.exceptions';
import { TrainerSessionOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-services/trainer-coaching-sessions-orchestrator.service';
import { TrainerSessionQueryService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-services/trainer-coaching-sessions-query.service';
import { createSessionsHarness } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-tests/harness/coaching-sessions.harness';
import {
  buildSeedSessionRows,
  HARNESS_SESSION_BRANCH_ID,
  HARNESS_SESSION_ID,
  HARNESS_SESSION_MEMBER_ID,
  HARNESS_SESSION_STAFF_ID,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-tests/harness/coaching-sessions.seed';

describe('TrainerCoachingSessions Services', () => {
  it('lists PT sessions, returns [] honestly for Group filter, and returns [] for booking requests', async () => {
    const h = await createSessionsHarness();
    const svc = h.moduleRef.get(TrainerSessionQueryService);
    h.readRepo.findTrainerStaffByUserId.mockResolvedValue({
      id: HARNESS_SESSION_STAFF_ID,
      full_name: 'Coach Arjun',
      primary_branch_id: HARNESS_SESSION_BRANCH_ID,
    });
    h.readRepo.findSessionsForTrainer.mockResolvedValueOnce(buildSeedSessionRows());

    const pt = await svc.listSessions(h.actor, { date: '2026-12-28', filter: 'All' });
    expect(Array.isArray(pt)).toBe(true);
    expect(pt).toHaveLength(1);
    expect(pt[0]?.status).toBe('Upcoming');

    const grp = await svc.listSessions(h.actor, { date: '2026-12-28', filter: 'Group' });
    expect(grp).toEqual([]);

    h.readRepo.findAssignedMembers.mockResolvedValueOnce([]);
    const members = await svc.listMembers(h.actor);
    expect(Array.isArray(members)).toBe(true);
    expect(members).toEqual([]);

    const reqs = await svc.listBookingRequests(h.actor);
    expect(reqs).toEqual([]);
  });

  it('enforces memberId required, assignment check, and slot overlap conflict on create', async () => {
    const h = await createSessionsHarness();
    const orch = h.moduleRef.get(TrainerSessionOrchestratorService);
    const base = { date: '2027-01-10', time: '09:00', duration: '60m', type: 'PT' as const };

    await expect(orch.createSession(h.actor, base, 'k1')).rejects.toThrow(TrainerSessionMemberRequiredException);

    h.readRepo.findTrainerStaffByUserId.mockResolvedValue({
      id: HARNESS_SESSION_STAFF_ID,
      full_name: 'Coach Arjun',
      primary_branch_id: HARNESS_SESSION_BRANCH_ID,
    });
    h.readRepo.isMemberAssignedToTrainer.mockResolvedValueOnce(false);
    await expect(orch.createSession(h.actor, { ...base, memberId: HARNESS_SESSION_MEMBER_ID }, 'k2')).rejects.toThrow(TrainerSessionMemberNotAssignedException);

    h.readRepo.isMemberAssignedToTrainer.mockResolvedValueOnce(true);
    h.readRepo.hasOverlappingSession.mockResolvedValueOnce(true);
    await expect(orch.createSession(h.actor, { ...base, memberId: HARNESS_SESSION_MEMBER_ID }, 'k3')).rejects.toThrow(TrainerSessionSlotConflictException);
  });

  it('creates a PT session returning 201 and emits outbox event', async () => {
    const h = await createSessionsHarness();
    const orch = h.moduleRef.get(TrainerSessionOrchestratorService);
    h.readRepo.findTrainerStaffByUserId.mockResolvedValue({
      id: HARNESS_SESSION_STAFF_ID,
      full_name: 'Coach Arjun',
      primary_branch_id: HARNESS_SESSION_BRANCH_ID,
    });
    h.readRepo.isMemberAssignedToTrainer.mockResolvedValueOnce(true);
    h.readRepo.hasOverlappingSession.mockResolvedValueOnce(false);
    h.writeRepo.insertSession.mockResolvedValueOnce(HARNESS_SESSION_ID);
    h.readRepo.findSessionById.mockResolvedValueOnce(buildSeedSessionRows()[0]!);

    const res = await orch.createSession(
      h.actor,
      { memberId: HARNESS_SESSION_MEMBER_ID, date: '2027-01-10', time: '09:00 AM', duration: '60m', type: 'PT', location: 'Studio A' },
      'k4',
    );
    expect(res.statusCode).toBe(HttpStatus.CREATED);
    expect(h.writeRepo.lockTrainerStaffRow).toHaveBeenCalledTimes(1);
    expect(h.writeRepo.recordEventAndAudit).toHaveBeenCalledTimes(1);
  });

  it('handles dual-intent attendance (COMPLETED) and no-show (MISSED) without mutating sibling tables', async () => {
    const h = await createSessionsHarness();
    const orch = h.moduleRef.get(TrainerSessionOrchestratorService);
    h.readRepo.findTrainerStaffByUserId.mockResolvedValue({
      id: HARNESS_SESSION_STAFF_ID,
      full_name: 'Coach Arjun',
      primary_branch_id: HARNESS_SESSION_BRANCH_ID,
    });

    h.readRepo.findSessionById.mockResolvedValueOnce(buildSeedSessionRows()[0]!);
    const noShow = await orch.markAttendanceOrNoShow(h.actor, HARNESS_SESSION_ID, {}, 'k5');
    expect(noShow.body.data).toBeNull();
    expect(h.writeRepo.updateSessionStatus).toHaveBeenLastCalledWith(expect.anything(), expect.any(String), HARNESS_SESSION_STAFF_ID, HARNESS_SESSION_ID, 'MISSED');

    h.readRepo.findSessionById.mockResolvedValueOnce(buildSeedSessionRows()[0]!);
    const done = await orch.markAttendanceOrNoShow(h.actor, HARNESS_SESSION_ID, { memberIds: [HARNESS_SESSION_MEMBER_ID] }, 'k6');
    expect(done.body.data).toBeNull();
    expect(h.writeRepo.recordEventAndAudit).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ eventName: TRAINER_SESSION_EVENTS.COMPLETED }));

    h.readRepo.findSessionById.mockResolvedValueOnce({ ...buildSeedSessionRows()[0]!, status: 'COMPLETED' });
    await expect(orch.markAttendanceOrNoShow(h.actor, HARNESS_SESSION_ID, {}, 'k7')).rejects.toThrow(TrainerSessionInvalidStateException);
  });

  it('soft-cancels sessions and returns honest 404 on unbacked booking requests', async () => {
    const h = await createSessionsHarness();
    const orch = h.moduleRef.get(TrainerSessionOrchestratorService);
    h.readRepo.findTrainerStaffByUserId.mockResolvedValue({
      id: HARNESS_SESSION_STAFF_ID,
      full_name: 'Coach Arjun',
      primary_branch_id: HARNESS_SESSION_BRANCH_ID,
    });

    h.readRepo.findSessionById.mockResolvedValueOnce(buildSeedSessionRows()[0]!);
    const cancelled = await orch.cancelSession(h.actor, HARNESS_SESSION_ID, 'k8');
    expect(cancelled.body.data).toBeNull();
    expect(h.writeRepo.cancelSession).toHaveBeenCalledTimes(1);

    await expect(orch.respondBookingRequest(h.actor, HARNESS_SESSION_ID, 'accept', 'k9')).rejects.toThrow(TrainerBookingRequestNotFoundException);
  });
});
