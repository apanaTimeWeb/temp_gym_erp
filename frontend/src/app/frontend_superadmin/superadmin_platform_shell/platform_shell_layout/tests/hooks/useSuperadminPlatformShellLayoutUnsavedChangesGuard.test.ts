import { act, renderHook } from '@testing-library/react';
import { createElement } from 'react';
import type { ReactNode } from 'react';
import { ConfirmContext } from '@/components/ui/Feedback/ConfirmProvider';
import { describe, expect, it, vi } from 'vitest';

import { useSuperadminPlatformShellLayoutUnsavedChangesGuard } from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_layout/hooks/useSuperadminPlatformShellLayoutUnsavedChangesGuard';

const navigation = vi.hoisted(() => ({ push: vi.fn() }));
const translate = (key: string) => key;
vi.mock('next/navigation', () => ({ useRouter: () => navigation }));
vi.mock('next-intl', () => ({ useTranslations: () => translate }));

function createRouteAnchor() {
  const anchor = document.createElement('a');
  anchor.href = '/frontend_superadmin/test-guard-target';
  document.body.appendChild(anchor);
  return anchor;
}

describe('useSuperadminPlatformShellLayoutUnsavedChangesGuard', () => {
  it('blocks browser exit when the form is dirty and removes listeners when clean', () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const { rerender, unmount } = renderHook(({ dirty }) => useSuperadminPlatformShellLayoutUnsavedChangesGuard(dirty, 'Unsaved'), { initialProps: { dirty: true } });
    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    rerender({ dirty: false });
    unmount();
    expect(confirmSpy).not.toHaveBeenCalled();
    confirmSpy.mockRestore();
  });
});


describe('useSuperadminPlatformShellLayoutUnsavedChangesGuard popstate lock', () => {
  it('suppresses a re-entrant popstate while confirmation is pending', async () => {
    const forwardSpy = vi.spyOn(window.history, 'forward').mockImplementation(() => undefined);
    const { unmount } = renderHook(() => useSuperadminPlatformShellLayoutUnsavedChangesGuard(true, 'Unsaved'));
    window.dispatchEvent(new PopStateEvent('popstate'));
    window.dispatchEvent(new PopStateEvent('popstate'));
    expect(forwardSpy).toHaveBeenCalledTimes(1);
    unmount();
    forwardSpy.mockRestore();
  });
});

describe('dirty navigation confirmation authority', () => {
  it('denies a same-origin route link without a confirmation provider', async () => {
    navigation.push.mockClear();
    const view = renderHook(() => useSuperadminPlatformShellLayoutUnsavedChangesGuard(true, 'Unsaved'));
    const anchor = createRouteAnchor();
    try {
      const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
      await act(async () => { anchor.dispatchEvent(event); });
      expect(event.defaultPrevented).toBe(true);
      expect(navigation.push).not.toHaveBeenCalled();
    } finally {
      anchor.remove();
      view.unmount();
    }
  });

  it('navigates only after the actual provider explicitly approves', async () => {
    navigation.push.mockClear();
    const confirm = vi.fn().mockResolvedValue(true);
    const wrapper = ({ children }: { children: ReactNode }) => createElement(ConfirmContext.Provider, { value: { confirm } }, children);
    const view = renderHook(() => useSuperadminPlatformShellLayoutUnsavedChangesGuard(true, 'Unsaved'), { wrapper });
    const anchor = createRouteAnchor();
    try {
      await act(async () => { anchor.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 })); });
      expect(confirm).toHaveBeenCalledTimes(1);
      expect(navigation.push).toHaveBeenCalledWith('/frontend_superadmin/test-guard-target');
    } finally {
      anchor.remove();
      view.unmount();
    }
  });

  it('stays on page when confirmation resolves false and ignores hash-only or malformed hrefs', async () => {
    navigation.push.mockClear();
    const confirm = vi.fn().mockResolvedValue(false);
    const wrapper = ({ children }: { children: ReactNode }) => createElement(ConfirmContext.Provider, { value: { confirm } }, children);
    const view = renderHook(() => useSuperadminPlatformShellLayoutUnsavedChangesGuard(true, 'Unsaved'), { wrapper });
    const routeAnchor = createRouteAnchor();
    const hashAnchor = document.createElement('a');
    hashAnchor.setAttribute('href', '#section-2');
    const malformedAnchor = document.createElement('a');
    malformedAnchor.setAttribute('href', 'http://[invalid');
    document.body.append(hashAnchor, malformedAnchor);
    try {
      await act(async () => { routeAnchor.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 })); });
      expect(confirm).toHaveBeenCalledTimes(1);
      expect(navigation.push).not.toHaveBeenCalled();

      await act(async () => {
        hashAnchor.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
        malformedAnchor.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
      });
      expect(confirm).toHaveBeenCalledTimes(1);
    } finally {
      routeAnchor.remove();
      hashAnchor.remove();
      malformedAnchor.remove();
      view.unmount();
    }
  });
});
