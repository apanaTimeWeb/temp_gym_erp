// RESPONSIBILITY: Behavioral UI integration tests for cache telemetry loading, error retry, global flush confirmation, and tenant flush modal flows.
import React from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { ConfirmProvider } from '@/components/ui/Feedback/ConfirmProvider';

import SuperadminSystemOpsCacheManagementMain from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/components/SuperadminSystemOpsCacheManagementMain';
import enMessages from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/locales/superadmin_system_ops_cache_management_en.json';
import { setSuperadminSystemOpsCacheManagementScenario } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/mocks/scenarios/superadmin_system_ops_cache_management.scenarios';
import { cacheMockServer, resetCacheHarness } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/tests/harness/bootstrap';

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => '/frontend_superadmin/superadmin_system_ops/system_ops_cache_management',
}));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => true,
    user: { id: 'sa-1', name: 'Super Admin', email: 'sa@example.com', role: 'superadmin', tenantId: 'tenant-1' },
  }),
}));
vi.mock('@/hooks/useUrlState', () => ({
  useUrlState: () => ({ getParam: (_key: string, fallback: string) => fallback, setParam: vi.fn() }),
}));
vi.mock('@/components/ui/Tooltip', () => ({
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

function renderCacheManagementMain() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } },
  });
  return render(
    <NextIntlClientProvider locale="en" messages={enMessages}>
      <QueryClientProvider client={client}>
        <ConfirmProvider>
          <SuperadminSystemOpsCacheManagementMain />
        </ConfirmProvider>
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

beforeAll(() => cacheMockServer.listen({ onUnhandledRequest: 'error' }));
afterAll(() => cacheMockServer.close());
afterEach(() => {
  resetCacheHarness();
  vi.clearAllMocks();
});

describe('SuperadminSystemOpsCacheManagementMain workflows', () => {
  it('renders loading then live telemetry and completes confirmed global cache flush', async () => {
    renderCacheManagementMain();
    expect(screen.getByText('Loading Redis telemetry…')).toBeInTheDocument();

    await waitFor(() => expect(screen.getByRole('heading', { level: 3, name: 'Redis Memory' })).toBeInTheDocument());
    expect(screen.getByText('Cache Hit Ratio')).toBeInTheDocument();

    fireEvent.click(
      screen.getByTestId(
        'superadmin_system_ops_cache_management-superadmin-system-ops-infrastructure-redis-controls-redis-controls-flush-all',
      ),
    );

    await waitFor(() => expect(screen.getByText('Flush global cache?')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Flush all tenants' }));

    await waitFor(() => expect(screen.getByText('0')).toBeInTheDocument());
  });

  it('exposes retry on telemetry error and opens tenant flush modal with search + selection', async () => {
    setSuperadminSystemOpsCacheManagementScenario('server_error');
    renderCacheManagementMain();

    await waitFor(() => expect(screen.getByText('Redis telemetry could not be loaded.')).toBeInTheDocument());
    setSuperadminSystemOpsCacheManagementScenario('default');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(screen.getByRole('heading', { level: 3, name: 'Redis Memory' })).toBeInTheDocument());

    fireEvent.click(
      screen.getByTestId(
        'superadmin_system_ops_cache_management-superadmin-system-ops-infrastructure-redis-controls-redis-controls-flush-tenant',
      ),
    );

    const dialog = await screen.findByRole('dialog');
    await waitFor(() => expect(within(dialog).getByTestId('superadmin_system_ops_cache_management-flush-tenant-modal-action5-0')).toBeInTheDocument());

    const selectAllButton = within(dialog).getByTestId(
      'superadmin_system_ops_cache_management-superadmin-system-ops-infrastructure-flush-tenant-modal-tenant-modal-select-all',
    );
    fireEvent.click(selectAllButton);

    const confirmFlush = within(dialog).getByTestId(
      'superadmin_system_ops_cache_management-superadmin-system-ops-infrastructure-flush-tenant-modal-flush-tenant-modal-control',
    );
    expect(confirmFlush).toBeEnabled();
    fireEvent.click(confirmFlush);

    await waitFor(() => expect(screen.getByText('Flush tenant cache?')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Flush cache' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Flush Specific Tenant' })).not.toBeInTheDocument());
  });
});
