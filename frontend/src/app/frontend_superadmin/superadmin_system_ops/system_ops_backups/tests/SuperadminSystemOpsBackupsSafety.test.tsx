import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { logger } from '@/lib/logger';

import { SUPERADMIN_BACKUPS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/api/superadmin_system_ops_backups.query_keys';
import { SuperadminSystemOpsBackupsErrorBoundary } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/components/SuperadminSystemOpsBackupsErrorBoundary';
import SuperadminSystemOpsBackupsMain from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/components/SuperadminSystemOpsBackupsMain';
import RouteErrorBoundary from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/error';
import SuperadminSystemOpsBackupsHarness from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/tests/harness/SuperadminSystemOpsBackupsHarness';
import {
  createSuperadminSystemOpsBackupsFormApiError,
  sanitizeSuperadminBackupsMessage,
  SUPERADMIN_BACKUPS_HTTP_STATUS,
} from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/utils/SuperadminSystemOpsBackupsFormApiErrors';

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  },
}));

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => false, user: { id: 'sa-1', role: 'SUPERADMIN', tenantId: 'global' } }),
}));

vi.mock('@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/hooks/useSuperadminSystemOpsBackupsMainViewModel', () => ({
  useSuperadminSystemOpsBackupsMainViewModel: () => ({
    search: '',
    statusFilter: 'ALL',
    currentPage: 1,
    total: 0,
    totalPages: 1,
    data: [],
    isPending: false,
    isError: false,
    refetch: vi.fn(),
    setSearch: vi.fn(),
    setStatusFilter: vi.fn(),
    setCurrentPage: vi.fn(),
    downloadBackup: vi.fn(),
    isTriggering: false,
    triggerModalOpen: false,
    scheduleModalOpen: false,
    restoreModalOpen: false,
    selectedBackup: null,
    restoreConfirmText: '',
    setRestoreConfirmText: vi.fn(),
    handleRestoreClick: vi.fn(),
    openTriggerModal: vi.fn(),
    closeTriggerModal: vi.fn(),
    openScheduleModal: vi.fn(),
    closeScheduleModal: vi.fn(),
    closeRestoreModal: vi.fn(),
  }),
}));

const ExplodingChild = () => {
  throw new Error('SELECT * FROM secret_backups_table');
};

describe('SuperadminSystemOpsBackups safety, privacy, a11y, and HI localization', () => {
  it('masks 5xx, SQL/ORM, and credential leaks in messages and FormApiErrors', () => {
    const fallback = 'कार्रवाई विफल हुई। कृपया फिर प्रयास करें।';
    expect(sanitizeSuperadminBackupsMessage('Raw DB dump error', fallback, SUPERADMIN_BACKUPS_HTTP_STATUS.INTERNAL_SERVER_ERROR)).toBe(fallback);
    expect(sanitizeSuperadminBackupsMessage('PrismaClientKnownRequestError: unique constraint failed', fallback)).toBe(fallback);
    expect(sanitizeSuperadminBackupsMessage('Validation failed', fallback, SUPERADMIN_BACKUPS_HTTP_STATUS.BAD_REQUEST)).toBe('Validation failed');

    const maskedError = createSuperadminSystemOpsBackupsFormApiError(
      {
        message: 'SELECT * FROM backup_secrets',
        statusCode: SUPERADMIN_BACKUPS_HTTP_STATUS.INTERNAL_SERVER_ERROR,
        validationErrors: [{ field: 'cronExpression', message: 'postgres syntax error' }],
      },
      fallback,
    );
    expect(maskedError.message).toBe(fallback);
    expect(maskedError.validationErrors).toEqual([]);
  });

  it('builds isolated session-scoped query keys', () => {
    expect(SUPERADMIN_BACKUPS_QUERY_KEYS.scopedAll({ userId: 'u1', role: 'SUPERADMIN', tenantId: 't1' })).toEqual([
      'superadmin_system_ops_backups',
      'backups',
      't1:SUPERADMIN:u1',
    ]);
    expect(SUPERADMIN_BACKUPS_QUERY_KEYS.scopedSchedule(null)).toEqual([
      'superadmin_system_ops_backups',
      'backups',
      'global:unknown:anonymous',
      'schedule',
    ]);
  });

  it('renders Hindi Devanagari UI and combobox aria-label without Arabic strings', () => {
    render(
      <SuperadminSystemOpsBackupsHarness locale="hi">
        <SuperadminSystemOpsBackupsMain />
      </SuperadminSystemOpsBackupsHarness>,
    );

    expect(screen.getByRole('heading', { name: 'टेनेंट डेटाबेस बैकअप' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'स्थिति के अनुसार बैकअप फ़िल्टर करें' })).toBeInTheDocument();
    expect(screen.getByText('सभी स्थितियाँ')).toBeInTheDocument();
    expect(document.body.textContent ?? '').not.toMatch(/[\u0600-\u06FF]/);
  });

  it('wires aria-labelledby and sanitized logger payloads in local and route error boundaries', () => {
    const errorSpy = vi.mocked(logger.error);
    errorSpy.mockClear();

    render(
      <SuperadminSystemOpsBackupsHarness locale="hi">
        <SuperadminSystemOpsBackupsErrorBoundary>
          <ExplodingChild />
        </SuperadminSystemOpsBackupsErrorBoundary>
      </SuperadminSystemOpsBackupsHarness>,
    );

    const alert = screen.getByRole('alert');
    const labelledBy = alert.getAttribute('aria-labelledby');
    expect(labelledBy).toBeTruthy();
    expect(document.getElementById(labelledBy!)).toHaveTextContent('अनुभाग लोड नहीं हो सका');
    expect(errorSpy).toHaveBeenCalledWith(
      'system_ops_backups render boundary caught error',
      expect.objectContaining({ name: 'Error', componentStackDepth: expect.any(Number) }),
    );
    expect(JSON.stringify(errorSpy.mock.calls)).not.toContain('secret_backups_table');

    errorSpy.mockClear();
    const reset = vi.fn();
    render(
      <SuperadminSystemOpsBackupsHarness locale="hi">
        <RouteErrorBoundary error={Object.assign(new Error('SQL credential leak'), { digest: 'DIGEST-99' })} reset={reset} />
      </SuperadminSystemOpsBackupsHarness>,
    );

    expect(errorSpy).toHaveBeenCalledWith('system_ops_backups route error boundary caught error', {
      name: 'Error',
      digest: 'DIGEST-99',
    });
    expect(JSON.stringify(errorSpy.mock.calls)).not.toContain('SQL credential leak');
    fireEvent.click(screen.getByRole('button', { name: 'फिर से प्रयास करें' }));
    expect(reset).toHaveBeenCalledTimes(1);
  });
});
