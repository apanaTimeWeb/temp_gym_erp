import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';

import ManagerNavigationContextSwitcher from '@/app/frontend_manager/manager_navigation/components/ManagerNavigationContextSwitcher';

const notifyLocalSessionInvalidated = vi.fn();
const toastError = vi.fn();
let mockUser: unknown = null;

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/usePermissions', () => ({ usePermissions: () => ({ user: mockUser }) }));
vi.mock('@/lib/session_events', () => ({
  notifyLocalSessionInvalidated: () => notifyLocalSessionInvalidated(),
}));
vi.mock('@/lib/toast', () => ({
  toast: { error: (...args: unknown[]) => toastError(...args) },
}));

describe('ManagerNavigationContextSwitcher', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    notifyLocalSessionInvalidated.mockReset();
    toastError.mockReset();
    mockUser = null;
  });

  it('renders static branch badge when fewer than 2 contexts exist', () => {
    mockUser = { tenantId: 'g1', branchId: 'b1', branchName: 'Main Branch', availableContexts: [] };
    render(<ManagerNavigationContextSwitcher />);
    expect(screen.getByTestId('manager-header-branch-badge')).toHaveTextContent('Main Branch');
  });

  it('restores focus on Escape and switches context with cache clear and Idempotency-Key', async () => {
    const qc = new QueryClient();
    const clearSpy = vi.spyOn(qc, 'clear');
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );
    mockUser = {
      tenantId: 'g1',
      branchId: 'b1',
      branchName: 'Branch One',
      availableContexts: [
        { gymId: 'g1', gymName: 'Iron Peak', branchId: 'b1', branchName: 'Branch One', role: 'MANAGER', isPrimary: true },
        { gymId: 'g1', gymName: 'Iron Peak', branchId: 'b2', branchName: 'Branch Two', role: 'MANAGER', isPrimary: false },
      ],
    };

    render(
      <QueryClientProvider client={qc}>
        <ManagerNavigationContextSwitcher />
      </QueryClientProvider>,
    );

    const trigger = screen.getByTestId('manager-header-context-switcher');
    fireEvent.click(trigger);
    expect(screen.getByTestId('manager-header-context-menu')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByTestId('manager-header-context-menu')).toBeNull();
    expect(trigger).toHaveFocus();

    fireEvent.click(trigger);
    fireEvent.click(screen.getByTestId('manager-context-option-b2'));

    await waitFor(() => expect(notifyLocalSessionInvalidated).toHaveBeenCalledTimes(1));
    expect(clearSpy).toHaveBeenCalledTimes(1);
    const callInit = fetchSpy.mock.calls[0]?.[1];
    expect(callInit?.cache).toBe('no-store');
    expect(callInit?.redirect).toBe('error');
    expect(callInit?.credentials).toBe('same-origin');
    expect((callInit?.headers as Record<string, string>)['Idempotency-Key']).toMatch(/^[0-9a-f-]{36}$/i);
  });

  it('shows localized fallback error toast on network failure without crashing', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('Failed to fetch'));
    mockUser = {
      tenantId: 'g1',
      branchId: 'b1',
      branchName: 'Branch One',
      availableContexts: [
        { gymId: 'g1', gymName: 'Iron Peak', branchId: 'b1', branchName: 'Branch One', role: 'MANAGER', isPrimary: true },
        { gymId: 'g1', gymName: 'Iron Peak', branchId: 'b2', branchName: 'Branch Two', role: 'MANAGER', isPrimary: false },
      ],
    };

    render(<ManagerNavigationContextSwitcher />);
    fireEvent.click(screen.getByTestId('manager-header-context-switcher'));
    fireEvent.click(screen.getByTestId('manager-context-option-b2'));

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith('CONTEXT_SWITCH_NETWORK_ERROR', {
        id: 'manager-context-switch-error',
      }),
    );
  });

  it('masks 5xx error details and reuses the same Idempotency-Key across retries', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: false, message: 'Postgres ECONNREFUSED stack' }), {
          status: 500,
          headers: { 'content-type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: false, message: 'Postgres ECONNREFUSED stack' }), {
          status: 500,
          headers: { 'content-type': 'application/json' },
        }),
      );
    mockUser = {
      tenantId: 'g1',
      branchId: 'b1',
      branchName: 'Branch One',
      availableContexts: [
        { gymId: 'g1', gymName: 'Iron Peak', branchId: 'b1', branchName: 'Branch One', role: 'MANAGER', isPrimary: true },
        { gymId: 'g1', gymName: 'Iron Peak', branchId: 'b2', branchName: 'Branch Two', role: 'MANAGER', isPrimary: false },
      ],
    };

    render(<ManagerNavigationContextSwitcher />);
    fireEvent.click(screen.getByTestId('manager-header-context-switcher'));
    fireEvent.click(screen.getByTestId('manager-context-option-b2'));
    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith('CONTEXT_SWITCH_ERROR', {
        id: 'manager-context-switch-error',
      }),
    );

    fireEvent.click(screen.getByTestId('manager-context-option-b2'));
    await waitFor(() => expect(fetchSpy).toHaveBeenCalledTimes(2));
    const key1 = (fetchSpy.mock.calls[0]?.[1]?.headers as Record<string, string>)['Idempotency-Key'];
    const key2 = (fetchSpy.mock.calls[1]?.[1]?.headers as Record<string, string>)['Idempotency-Key'];
    expect(key1).toBeTruthy();
    expect(key1).toBe(key2);
  });
});
