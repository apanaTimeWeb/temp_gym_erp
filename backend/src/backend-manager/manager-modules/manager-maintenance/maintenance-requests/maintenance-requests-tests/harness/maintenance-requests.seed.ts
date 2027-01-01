// RESPONSIBILITY: Deterministic offline seed builders for maintenance-requests unit tests and harness (Gate 8).
// FLOW: Unit tests -> buildSeededMaintenanceRequests() -> typed MaintenanceRequestEntity rows.

import {
  MaintenancePriority,
  MaintenanceRequestEntity,
  MaintenanceStatus,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-repositories/maintenance-request.entity';

export const HARNESS_GYM_ID = '11111111-1111-4111-8111-111111111111';
export const HARNESS_BRANCH_ID = '22222222-2222-4222-8222-222222222222';
export const HARNESS_TICKET_ID = '33333333-3333-4333-8333-333333333333';

/** Builds deterministic branch-scoped maintenance ticket entities matching frontend fixture semantics. */
export function buildSeededMaintenanceRequests(): MaintenanceRequestEntity[] {
  const ticket = new MaintenanceRequestEntity();
  ticket.id = HARNESS_TICKET_ID;
  ticket.gymId = HARNESS_GYM_ID;
  ticket.branchId = HARNESS_BRANCH_ID;
  ticket.equipmentName = 'AC Unit - Cardio Zone';
  ticket.issueSummary = 'AC not cooling';
  ticket.priority = MaintenancePriority.HIGH;
  ticket.status = MaintenanceStatus.IN_PROGRESS;
  ticket.assignedVendor = 'CoolTech Services';
  ticket.estimatedCostMinor = '150000';
  ticket.currency = 'INR';
  ticket.resolvedById = null;
  ticket.resolvedAt = null;
  ticket.createdAt = new Date('2026-12-20T14:30:00.000Z');
  ticket.updatedAt = new Date('2026-12-20T14:30:00.000Z');
  ticket.deletedAt = null;
  return [ticket];
}
