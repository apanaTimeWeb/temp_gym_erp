// RESPONSIBILITY: Deterministic offline seed builders for grievance-resolution unit tests and harness (Gate 8).
// FLOW: Unit tests -> buildSeededGrievances() -> typed GrievanceEntity rows.

import {
  GrievanceCategory,
  GrievanceEntity,
  GrievanceStatus,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-repositories/grievance.entity';

export const HARNESS_GYM_ID = '11111111-1111-4111-8111-111111111111';
export const HARNESS_BRANCH_ID = '22222222-2222-4222-8222-222222222222';
export const HARNESS_GRIEVANCE_ID = '33333333-3333-4333-8333-333333333333';
export const HARNESS_MEMBER_ID = '44444444-4444-4444-8444-444444444444';

/** Builds deterministic branch-scoped grievance entities matching frontend fixture semantics. */
export function buildSeededGrievances(): GrievanceEntity[] {
  const openTicket = new GrievanceEntity();
  openTicket.id = HARNESS_GRIEVANCE_ID;
  openTicket.gymId = HARNESS_GYM_ID;
  openTicket.branchId = HARNESS_BRANCH_ID;
  openTicket.memberId = HARNESS_MEMBER_ID;
  openTicket.memberName = 'Rahul Sharma';
  openTicket.category = GrievanceCategory.HYGIENE;
  openTicket.subject = 'Washroom smells bad and no handwash';
  openTicket.description = 'Washroom smells bad and no handwash';
  openTicket.status = GrievanceStatus.OPEN;
  openTicket.resolutionNote = null;
  openTicket.resolvedById = null;
  openTicket.resolvedAt = null;
  openTicket.createdAt = new Date('2026-12-20T08:30:00.000Z');
  openTicket.updatedAt = new Date('2026-12-20T08:30:00.000Z');
  openTicket.deletedAt = null;
  return [openTicket];
}
