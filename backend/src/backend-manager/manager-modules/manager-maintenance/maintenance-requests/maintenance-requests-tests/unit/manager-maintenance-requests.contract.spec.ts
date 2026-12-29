// RESPONSIBILITY: Contract verification for 8-state mock catalog, event names, anti-100x money fidelity, and RAG output (Rules 50, 101, 109, 117).
// FLOW: Jest -> pure contract assertions over mappers, domain helpers, and mock fixtures.

import { EVENT_NAME_PATTERN } from '@/core/event-registry.constants';

import { MANAGER_MAINTENANCE_REQUESTS_EVENTS } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-constants/manager-maintenance-requests-events.constants';
import {
  canResolveMaintenanceStatus,
  isValidMaintenanceCivilDate,
  resolveEstimatedCostMinor,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-domain/manager-maintenance-requests.domain';
import {
  mapMaintenanceDetailToRag,
  mapMaintenanceListToRag,
  mapMaintenanceStatsToRag,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-mappers/manager-maintenance-requests-rag.mapper';
import {
  toMaintenanceDomain,
  toMaintenanceWire,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-mappers/manager-maintenance-requests.mapper';
import {
  MaintenancePriority,
  MaintenanceStatus,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-repositories/maintenance-request.entity';
import { MAINTENANCE_MOCK_SCENARIOS } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-tests/fixtures/manager-maintenance-requests-mock-scenarios';
import { buildSeededMaintenanceRequests } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-tests/harness/maintenance-requests.seed';

describe('ManagerMaintenanceRequests Contracts', () => {
  it('exposes all 8 standard mock scenario keys', () => {
    expect(Object.keys(MAINTENANCE_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
  });

  it('uses strict 3-part SCREAMING_SNAKE_CASE event names (Rule 50)', () => {
    for (const evt of Object.values(MANAGER_MAINTENANCE_REQUESTS_EVENTS)) {
      expect(EVENT_NAME_PATTERN.test(evt)).toBe(true);
    }
  });

  it('preserves anti-100x minor-unit integers end-to-end (300000 -> 300000, Rule 109)', () => {
    const [entity] = buildSeededMaintenanceRequests();
    entity!.estimatedCostMinor = '300000';
    const wire = toMaintenanceWire(toMaintenanceDomain(entity!));
    expect(wire.estimatedCost).toBe(300000);
    expect(wire.estimatedCostMinor).toBe(300000);
    expect(wire.currency).toBe('INR');
    expect(resolveEstimatedCostMinor(300000, 300000)).toEqual({ conflict: false, value: 300000 });
    expect(resolveEstimatedCostMinor(300000, 3000)).toEqual({ conflict: true, value: undefined });
  });

  it('enforces resolvable maintenance workflow states', () => {
    expect(canResolveMaintenanceStatus(MaintenanceStatus.OPEN)).toBe(true);
    expect(canResolveMaintenanceStatus(MaintenanceStatus.IN_PROGRESS)).toBe(true);
    expect(canResolveMaintenanceStatus(MaintenanceStatus.RESOLVED)).toBe(false);
    expect(canResolveMaintenanceStatus(MaintenanceStatus.COMPLETED)).toBe(false);
    expect(canResolveMaintenanceStatus(MaintenanceStatus.CANCELLED)).toBe(false);
  });

  it('formats RAG Markdown projections cleanly with explicit minor units (Rule 117)', () => {
    const ticket = {
      id: '33333333-3333-4333-8333-333333333333',
      title: 'AC not cooling',
      equipment: 'AC Unit - Cardio Zone',
      status: MaintenanceStatus.OPEN,
      priority: MaintenancePriority.HIGH,
      assignedVendor: 'CoolTech Services',
      estimatedCost: 150000,
      estimatedCostMinor: 150000,
      currency: 'INR',
      reportedAt: '2026-12-20T14:30:00.000Z',
    };
    expect(mapMaintenanceListToRag([ticket])).toContain('150000 INR (minor)');
    expect(mapMaintenanceDetailToRag(ticket)).toContain('CoolTech Services');
    expect(
      mapMaintenanceStatsToRag({
        total: 4,
        open: 2,
        inProgress: 1,
        resolved: 1,
        completed: 0,
        cancelled: 0,
        openEstimatedCostMinor: 350000,
        currency: 'INR',
      }),
    ).toContain('350000 INR (minor)');
  });

  it('validates civil dates strictly and guards invalid Date objects in wire mapping', () => {
    expect(isValidMaintenanceCivilDate('2026-02-28')).toBe(true);
    expect(isValidMaintenanceCivilDate('2024-02-29')).toBe(true);
    expect(isValidMaintenanceCivilDate('2026-02-31')).toBe(false);
    expect(isValidMaintenanceCivilDate('2026-13-01')).toBe(false);

    const invalidDate = new Date('invalid');
    const [entity] = buildSeededMaintenanceRequests();
    const wire = toMaintenanceWire({
      ...toMaintenanceDomain(entity!),
      createdAt: invalidDate,
      resolvedAt: invalidDate,
    });
    expect(wire.reportedAt).toBe('');
    expect(wire.resolvedAt).toBeUndefined();
  });
});
