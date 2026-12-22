import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { logger } from '@/lib/logger';

import { SUPERADMIN_SYSTEM_OPS_MIGRATIONS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/api/superadmin_system_ops_migrations.query_keys';
import { SuperadminSystemOpsMigrationsErrorBoundary } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/components/SuperadminSystemOpsMigrationsErrorBoundary';
import SuperadminSystemOpsMigrationsMain from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/components/SuperadminSystemOpsMigrationsMain';
import RouteErrorBoundary from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/error';
import SuperadminSystemOpsMigrationsHarness from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/tests/harness/SuperadminSystemOpsMigrationsHarness';
import {
  sanitizeSuperadminMigrationsMessage,
  SUPERADMIN_MIGRATIONS_HTTP_STATUS,
} from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/utils/SuperadminSystemOpsMigrationsFeedback';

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

vi.mock('@/components/ui/Feedback/ConfirmProvider', () => ({
  useConfirm: () => ({ confirm: vi.fn().mockResolvedValue(false) }),
}));

vi.mock('@/app/frontend_superadmin/superadmin_system_ops/system_ops_migrations/api/superadmin_system_ops_migrations.api', () => ({
  migrationsApi: {
    fetchMigrations: vi.fn().mockResolvedValue({ success: true, message: 'ok', data: [], requestId: 'req-safety' }),
    startMigration: vi.fn(),
  },
}));

const ExplodingChild = () => {
  throw new Error('SELECT * FROM secret_migrations_table');
};

describe('SuperadminSystemOpsMigrations safety, privacy, a11y, and HI localization', () => {
  it('masks 5xx, SQL/ORM, and credential leaks while keeping safe domain messages', () => {
    const fallback = 'कार्रवाई विफल हुई। कृपया फिर से प्रयास करें।';
    expect(sanitizeSuperadminMigrationsMessage('Raw schema error', fallback, SUPERADMIN_MIGRATIONS_HTTP_STATUS.INTERNAL_SERVER_ERROR)).toBe(fallback);
    expect(sanitizeSuperadminMigrationsMessage('PrismaClientKnownRequestError: foreign key failed', fallback)).toBe(fallback);
    expect(sanitizeSuperadminMigrationsMessage('Tenant database is locked', fallback, SUPERADMIN_MIGRATIONS_HTTP_STATUS.LOCKED)).toBe('Tenant database is locked');
  });

  it('builds isolated session-scoped query keys', () => {
    expect(SUPERADMIN_SYSTEM_OPS_MIGRATIONS_QUERY_KEYS.scopedList({ userId: 'u1', role: 'SUPERADMIN', tenantId: 't1' })).toEqual([
      'superadmin_system_ops_migrations',
      'system-ops',
      'migrations',
      't1:SUPERADMIN:u1',
      'list',
    ]);
    expect(SUPERADMIN_SYSTEM_OPS_MIGRATIONS_QUERY_KEYS.scopedList(null)).toEqual([
      'superadmin_system_ops_migrations',
      'system-ops',
      'migrations',
      'global:unknown:anonymous',
      'list',
    ]);
  });

  it('renders Hindi localized view heading and empty rollout state', async () => {
    render(
      <SuperadminSystemOpsMigrationsHarness locale="hi">
        <SuperadminSystemOpsMigrationsMain />
      </SuperadminSystemOpsMigrationsHarness>,
    );

    expect(await screen.findByRole('heading', { name: 'स्कीमा रोलआउट्स' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'नया स्कीमा डिप्लॉय करें' })).toBeInTheDocument();
  });

  it('wires aria-labelledby and sanitized logger payloads in local and route error boundaries', () => {
    const errorSpy = vi.mocked(logger.error);
    errorSpy.mockClear();

    render(
      <SuperadminSystemOpsMigrationsHarness locale="hi">
        <SuperadminSystemOpsMigrationsErrorBoundary>
          <ExplodingChild />
        </SuperadminSystemOpsMigrationsErrorBoundary>
      </SuperadminSystemOpsMigrationsHarness>,
    );

    const alert = screen.getByRole('alert');
    const labelledBy = alert.getAttribute('aria-labelledby');
    expect(labelledBy).toBeTruthy();
    expect(document.getElementById(labelledBy!)).toHaveTextContent('अनुभाग लोड नहीं हो सका');
    expect(errorSpy).toHaveBeenCalledWith(
      'system_ops_migrations render boundary caught error',
      expect.objectContaining({ name: 'Error', componentStackDepth: expect.any(Number) }),
    );
    expect(JSON.stringify(errorSpy.mock.calls)).not.toContain('secret_migrations_table');

    errorSpy.mockClear();
    const reset = vi.fn();
    render(
      <SuperadminSystemOpsMigrationsHarness locale="hi">
        <RouteErrorBoundary error={Object.assign(new Error('SQL password leak'), { digest: 'DIGEST-36' })} reset={reset} />
      </SuperadminSystemOpsMigrationsHarness>,
    );

    expect(errorSpy).toHaveBeenCalledWith('system_ops_migrations route error boundary caught error', {
      name: 'Error',
      digest: 'DIGEST-36',
    });
    expect(JSON.stringify(errorSpy.mock.calls)).not.toContain('SQL password leak');
    fireEvent.click(screen.getByRole('button', { name: 'फिर से प्रयास करें' }));
    expect(reset).toHaveBeenCalledTimes(1);
  });
});
