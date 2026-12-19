import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  let settleConfirmation: ((approved: boolean) => void) | undefined;
  const confirm = vi.fn(() => new Promise<boolean>((resolve) => { settleConfirmation = resolve; }));
  return {
    confirm,
    push: vi.fn(),
    cancelConfirmation: () => settleConfirmation?.(false),
  };
});

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock('@/components/ui/Feedback/ConfirmProvider', () => ({ useConfirm: () => ({ confirm: mocks.confirm }) }));

import { useSuperadminAccountProfileOverviewUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/hooks/useSuperadminAccountProfileOverviewUnsavedChangesGuard';

describe('useSuperadminAccountProfileOverviewUnsavedChangesGuard', () => {
  beforeEach(() => {
    mocks.confirm.mockClear();
    mocks.push.mockClear();
  });

  it('suppresses a synthetic/re-entrant popstate while the dirty-navigation confirmation is pending', async () => {
    const forwardSpy = vi.spyOn(window.history, 'forward').mockImplementation(() => undefined);
    const { unmount } = renderHook(() => useSuperadminAccountProfileOverviewUnsavedChangesGuard(true, 'Unsaved changes'));

    act(() => window.dispatchEvent(new PopStateEvent('popstate')));
    expect(mocks.confirm).toHaveBeenCalledTimes(1);
    expect(forwardSpy).toHaveBeenCalledTimes(1);

    act(() => window.dispatchEvent(new PopStateEvent('popstate')));
    expect(mocks.confirm).toHaveBeenCalledTimes(1);
    expect(forwardSpy).toHaveBeenCalledTimes(1);

    await act(async () => {
      mocks.cancelConfirmation();
      await Promise.resolve();
    });
    expect(mocks.push).not.toHaveBeenCalled();

    unmount();
    forwardSpy.mockRestore();
  });

  it('ignores non-http links and fails closed when confirm rejects', async () => {
    mocks.confirm.mockRejectedValueOnce(new Error('dialog failed'));
    const { unmount } = renderHook(() => useSuperadminAccountProfileOverviewUnsavedChangesGuard(true, 'Unsaved changes'));

    const mailLink = document.createElement('a');
    mailLink.setAttribute('href', 'mailto:test@example.com');
    document.body.appendChild(mailLink);
    act(() => {
      mailLink.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
    expect(mocks.confirm).not.toHaveBeenCalled();
    mailLink.remove();

    const safeLink = document.createElement('a');
    safeLink.setAttribute('href', '/frontend_superadmin/superadmin_account/account_security');
    document.body.appendChild(safeLink);
    await act(async () => {
      safeLink.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      await Promise.resolve();
    });
    expect(mocks.confirm).toHaveBeenCalledTimes(1);
    expect(mocks.push).not.toHaveBeenCalled();
    safeLink.remove();

    unmount();
  });
});
