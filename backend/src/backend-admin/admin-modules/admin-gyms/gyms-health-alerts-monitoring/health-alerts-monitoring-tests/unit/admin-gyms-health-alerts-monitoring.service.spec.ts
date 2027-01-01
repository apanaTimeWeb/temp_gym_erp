// RESPONSIBILITY: Unit specs verifying domain validators, list/summary JSON+RAG+caching, dismiss atomicity, outbox, cache bump, and errors.
// FLOW: Jest -> domain helpers & createHealthAlertsHarness() -> zero network/DB.

import { HttpStatus } from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';

import { HEALTH_ALERTS_EVENTS } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-constants/admin-gyms-health-alerts-monitoring.constants';
import {
  assertAlertUuid,
  escapeLikePattern,
  parseOptionalBranchId,
  parseSeverityFilter,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-domain/admin-gyms-health-alerts-monitoring.domain';
import {
  HealthAlertsSummaryQueryDto,
  ListHealthAlertsQueryDto,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-dto/admin-gyms-health-alerts-monitoring-query.dto';
import {
  HealthAlertsAlreadyDismissedException,
  HealthAlertsInvalidIdException,
  HealthAlertsInvalidSeverityException,
  HealthAlertsMutationFailedException,
  HealthAlertsNotFoundException,
  HealthAlertsQueryFailedException,
  HealthAlertsUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-exceptions/admin-gyms-health-alerts-monitoring.exceptions';
import {
  GymHealthAlertSeverity,
  GymHealthAlertStatus,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-repositories/gym-health-alert.entity';
import { createHealthAlertsHarness } from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-tests/harness/gyms-health-alerts-monitoring.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

const GYM_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const BR_A = '11111111-1111-4111-8111-111111111111';
const ALERT_1 = '33333333-0000-4000-8000-000000000001';
const REQ_ID = '88888888-8888-4888-8888-888888888881';
const IDEMP_KEY = '55555555-5555-4555-8555-555555555555';

const ACTOR: AuthenticatedActor = {
  userId: '99999999-9999-4999-8999-999999999991',
  role: UserRole.ADMIN,
  deviceSessionId: '66666666-6666-4666-8666-666666666666',
  permVersion: 1,
};

function mockResponse(): { res: Response; status: jest.Mock; setHeader: jest.Mock } {
  const status = jest.fn();
  const setHeader = jest.fn();
  return { res: { status, setHeader } as unknown as Response, status, setHeader };
}

describe('admin-gyms/gyms-health-alerts-monitoring Service & Domain', () => {
  it('validates severity, UUIDs, and escapes PostgreSQL LIKE wildcards', () => {
    expect(parseSeverityFilter('ALL')).toBeNull();
    expect(parseSeverityFilter('critical')).toBe(GymHealthAlertSeverity.CRITICAL);
    expect(() => parseSeverityFilter('SEVERE')).toThrow(HealthAlertsInvalidSeverityException);
    expect(parseOptionalBranchId('all')).toBeNull();
    expect(parseOptionalBranchId(BR_A)).toBe(BR_A);
    expect(() => parseOptionalBranchId('g1')).toThrow(HealthAlertsInvalidIdException);
    expect(assertAlertUuid(ALERT_1)).toBe(ALERT_1);
    expect(() => assertAlertUuid('alert-1')).toThrow(HealthAlertsInvalidIdException);
    expect(escapeLikePattern('100%_test\\')).toBe('100\\%\\_test\\\\');
  });

  it('serves cached JSON and RAG Markdown for list and summary endpoints', async () => {
    const harness = createHealthAlertsHarness(GYM_A, REQ_ID);
    harness.readRepo.findAlerts.mockResolvedValueOnce({
      total: 1,
      rows: [{
        id: ALERT_1, gym_id: GYM_A, branch_id: BR_A, branch_name: 'Andheri East',
        alert_type: 'LOW_ATTENDANCE', severity: GymHealthAlertSeverity.CRITICAL, status: GymHealthAlertStatus.OPEN,
        title: 'Attendance Drop', message: 'Below 40% | check', metric_label: '38%', threshold_label: '< 40%',
        action_key: 'attendance', detected_at: '2026-12-24T08:00:00.000Z', resolved_at: null,
      }],
    });
    harness.readRepo.fetchSummary.mockResolvedValueOnce({
      total_alerts: 1, critical_alerts: 1, warning_alerts: 0, info_alerts: 0,
    });

    const listRes = mockResponse();
    const list = await harness.queryController.fetchAlerts(ACTOR, { page: 1, limit: 10 }, listRes.res);
    expect(typeof list).toBe('object');
    if (typeof list !== 'string') {
      expect(list.data[0]?.gymName).toBe('Andheri East');
      expect(list.meta.total).toBe(1);
    }

    const ragRes = mockResponse();
    const rag = await harness.queryController.fetchAlerts(ACTOR, { page: 1, limit: 10, format: 'rag' }, ragRes.res);
    expect(ragRes.setHeader).toHaveBeenCalledWith('Content-Type', 'text/markdown; charset=utf-8');
    expect(String(rag)).toContain('# Gym Health Alerts (1 of 1)');
    expect(harness.readRepo.findAlerts).toHaveBeenCalledTimes(1);

    const sumRes = mockResponse();
    const summary = await harness.queryController.fetchSummary(ACTOR, { format: 'rag' }, sumRes.res);
    expect(String(summary)).toContain('Total Active Alerts: 1');
  });

  it('dismisses alert atomically with outbox event, cache bump, and idempotent replay', async () => {
    const harness = createHealthAlertsHarness(GYM_A, REQ_ID);
    const r1 = mockResponse();
    const first = await harness.commandController.dismissAlert(ACTOR, ALERT_1, IDEMP_KEY, undefined, r1.res);
    expect(r1.status).toHaveBeenCalledWith(HttpStatus.OK);
    expect(first.data).toBeNull();
    expect(harness.eventsAndAudits).toHaveLength(1);
    expect(harness.eventsAndAudits[0]?.eventName).toBe(HEALTH_ALERTS_EVENTS.DISMISSED);
    expect(harness.redisCache.set).toHaveBeenCalledTimes(1);

    const r2 = mockResponse();
    await harness.commandController.dismissAlert(ACTOR, ALERT_1, IDEMP_KEY, undefined, r2.res);
    expect(r2.setHeader).toHaveBeenCalledWith(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    expect(harness.writeRepo.markResolved).toHaveBeenCalledTimes(1);
  });

  it('denies unauthenticated (401), missing/foreign (404), already dismissed (409), and masks DB errors (500)', async () => {
    const harness = createHealthAlertsHarness(GYM_A, REQ_ID);
    const { res } = mockResponse();

    await expect(harness.queryController.fetchAlerts(undefined, {}, res)).rejects.toThrow(HealthAlertsUnauthenticatedException);
    await expect(harness.commandController.dismissAlert(undefined, ALERT_1, IDEMP_KEY, undefined, res)).rejects.toThrow(HealthAlertsUnauthenticatedException);

    harness.writeRepo.lockByIdForGym.mockResolvedValueOnce(null);
    await expect(harness.orchestrator.dismissAlert(ACTOR, ALERT_1, undefined)).rejects.toThrow(HealthAlertsNotFoundException);

    harness.writeRepo.lockByIdForGym.mockResolvedValueOnce({
      id: ALERT_1, branch_id: BR_A, status: GymHealthAlertStatus.RESOLVED, severity: GymHealthAlertSeverity.INFO, alert_type: 'X',
    });
    await expect(harness.orchestrator.dismissAlert(ACTOR, ALERT_1, undefined)).rejects.toThrow(HealthAlertsAlreadyDismissedException);

    harness.readRepo.findAlerts.mockRejectedValueOnce(new Error('secret sql error'));
    await expect(harness.queryService.listAlerts({})).rejects.toThrow(HealthAlertsQueryFailedException);

    harness.writeRepo.markResolved.mockRejectedValueOnce(new Error('secret write error'));
    await expect(harness.orchestrator.dismissAlert(ACTOR, ALERT_1, undefined)).rejects.toThrow(HealthAlertsMutationFailedException);
  });

  it('validates ListHealthAlertsQueryDto and HealthAlertsSummaryQueryDto with class-validator whitelist', async () => {
    const opts = { whitelist: true, forbidNonWhitelisted: true };

    const validList = plainToInstance(ListHealthAlertsQueryDto, {
      severity: ' CRITICAL ',
      search: ' attendance ',
      branchId: BR_A,
      page: '2',
      limit: '25',
      format: 'json',
    });
    expect(validList.severity).toBe('CRITICAL');
    expect(validList.search).toBe('attendance');
    expect(validList.page).toBe(2);
    expect(validList.limit).toBe(25);
    expect(await validate(validList, opts)).toHaveLength(0);

    const invalidList = plainToInstance(ListHealthAlertsQueryDto, {
      page: '0',
      limit: '101',
      format: 'xml',
      extraField: 'nope',
    });
    const listErrs = await validate(invalidList, opts);
    expect(listErrs.map((e) => e.property).sort()).toEqual(['extraField', 'format', 'limit', 'page']);

    const validSummary = plainToInstance(HealthAlertsSummaryQueryDto, {
      branchId: ` ${BR_A} `,
      format: 'rag',
    });
    expect(validSummary.branchId).toBe(BR_A);
    expect(await validate(validSummary, opts)).toHaveLength(0);

    const invalidSummary = plainToInstance(HealthAlertsSummaryQueryDto, {
      format: 'csv',
      unexpected: 'x',
    });
    const sumErrs = await validate(invalidSummary, opts);
    expect(sumErrs.map((e) => e.property).sort()).toEqual(['format', 'unexpected']);
  });
});
