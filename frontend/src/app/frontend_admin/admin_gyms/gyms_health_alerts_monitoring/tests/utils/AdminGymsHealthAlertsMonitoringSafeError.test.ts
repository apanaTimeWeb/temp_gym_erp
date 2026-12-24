// RESPONSIBILITY: Verifies safe error masking, numeric 403 detection, tenant query scope guard, and fail-closed confirm hook.
// DATA FLOW: test cases → SafeError / QueryKeys / Confirm hook → assertions.

import { describe, expect, it } from 'vitest';
import { renderHook } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import {
  getSafeHealthAlertsErrorMessage,
  isForbiddenStatusError,
} from '@/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/utils/AdminGymsHealthAlertsMonitoringSafeError';
import { getAdminBackendMessage } from '@/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/components/feedback/AdminGymsHealthAlertsMonitoringBackendMessage';
import {
  ADMIN_GYM_HEALTH_ALERTS_QUERY_KEYS,
  isSameHealthAlertsTenantScope,
} from '@/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/constants/AdminGymsHealthAlertsMonitoringQueryKeys';
import { useAdminNavigationLayoutConfirm } from '@/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/hooks/useAdminGymsHealthAlertsMonitoringConfirm';

describe('gyms_health_alerts_monitoring safe error, scope guard, and fail-closed confirm', () => {
  it('passes plain-text 4xx messages through and masks 5xx/SQL/HTML/stack text', () => {
    expect(getSafeHealthAlertsErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: 'Alert already dismissed.' }, 'fallback')).toBe('Alert already dismissed.');
    expect(getSafeHealthAlertsErrorMessage({ statusCode: StatusCodes.INTERNAL_SERVER_ERROR, message: 'Database down' }, 'fallback')).toBe('fallback');
    expect(getSafeHealthAlertsErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: '<script>alert(1)</script>' }, 'fallback')).toBe('fallback');
    expect(getSafeHealthAlertsErrorMessage({ statusCode: StatusCodes.BAD_REQUEST, message: 'SELECT * FROM alerts' }, 'fallback')).toBe('fallback');
    expect(getAdminBackendMessage(new Error('Raw unhandled crash'))).toBeNull();
    expect(getAdminBackendMessage({ statusCode: StatusCodes.NOT_FOUND, message: 'Alert not found' })).toBe('Alert not found');
  });

  it('detects HTTP 403 strictly from numeric status fields', () => {
    expect(isForbiddenStatusError({ status: StatusCodes.FORBIDDEN })).toBe(true);
    expect(isForbiddenStatusError({ statusCode: StatusCodes.FORBIDDEN })).toBe(true);
    expect(isForbiddenStatusError({ response: { status: StatusCodes.FORBIDDEN } })).toBe(true);
    expect(isForbiddenStatusError({ message: '403 Forbidden' })).toBe(false);
  });

  it('matches tenantScope strictly across queryKey[1..4] including userId', () => {
    const scope = { tenantId: '99999999-9999-4999-8999-999999999901', branchId: '11111111-1111-4111-8111-111111111101', role: 'admin', userId: 'u1' };
    const key = ADMIN_GYM_HEALTH_ALERTS_QUERY_KEYS.scopedKey(scope, 'list');
    expect(isSameHealthAlertsTenantScope(key, scope)).toBe(true);
    expect(isSameHealthAlertsTenantScope(key, { ...scope, userId: 'u2' })).toBe(false);
    expect(isSameHealthAlertsTenantScope(key, { ...scope, tenantId: 't2' })).toBe(false);
    expect(isSameHealthAlertsTenantScope(['admin_gym_health_alerts', 't1'], scope)).toBe(false);
  });

  it('fails closed when confirm context is unavailable', async () => {
    const { result } = renderHook(() => useAdminNavigationLayoutConfirm());
    await expect(result.current.confirm({ title: 'Dismiss', message: 'Confirm?' })).resolves.toBe(false);
  });
});
