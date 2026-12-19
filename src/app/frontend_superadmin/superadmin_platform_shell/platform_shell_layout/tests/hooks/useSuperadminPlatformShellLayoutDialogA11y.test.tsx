import { createElement } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useSuperadminPlatformShellLayoutDialogA11y } from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_layout/hooks/useSuperadminPlatformShellLayoutDialogA11y';

function Harness({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useSuperadminPlatformShellLayoutDialogA11y(open, onClose);
  return createElement('div', null,
    createElement('button', { type: 'button', 'data-testid': 'trigger' }, 'Trigger'),
    open ? createElement('div', { ref, role: 'dialog', 'aria-modal': 'true' },
      createElement('button', { type: 'button', 'data-autofocus': 'true', 'data-testid': 'first' }, 'First'),
      createElement('button', { type: 'button', 'data-testid': 'last' }, 'Last')) : null,
  );
}

afterEach(() => { document.body.style.overflow = ''; vi.restoreAllMocks(); });

describe('useSuperadminPlatformShellLayoutDialogA11y', () => {
  it('focuses the first dialog control, traps Tab, and restores focus and scroll state', async () => {
    document.body.style.overflow = 'auto';
    const view = render(createElement(Harness, { open: false, onClose: vi.fn() }));
    const trigger = screen.getByTestId('trigger');
    trigger.focus();
    view.rerender(createElement(Harness, { open: true, onClose: vi.fn() }));
    await waitFor(() => expect(screen.getByTestId('first')).toHaveFocus());
    expect(document.body.style.overflow).toBe('hidden');
    screen.getByTestId('last').focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(screen.getByTestId('first')).toHaveFocus();
    view.rerender(createElement(Harness, { open: false, onClose: vi.fn() }));
    expect(document.body.style.overflow).toBe('auto');
    expect(trigger).toHaveFocus();
  });

  it('keeps focus on an empty dialog and cancels deferred focus on close', async () => {
    function EmptyHarness({ open }: { open: boolean }) {
      const ref = useSuperadminPlatformShellLayoutDialogA11y(open);
      return createElement('div', null,
        createElement('button', { 'data-testid': 'empty-trigger' }, 'Trigger'),
        open ? createElement('div', { ref, role: 'dialog', 'aria-modal': 'true' }) : null);
    }
    const view = render(createElement(EmptyHarness, { open: false }));
    const trigger = screen.getByTestId('empty-trigger');
    trigger.focus();
    view.rerender(createElement(EmptyHarness, { open: true }));
    await waitFor(() => expect(screen.getByRole('dialog')).toHaveFocus());
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(screen.getByRole('dialog')).toHaveFocus();
    view.rerender(createElement(EmptyHarness, { open: false }));
    expect(trigger).toHaveFocus();
  });

  it('gives the topmost nested dialog exclusive Escape ownership and retains the scroll lock', async () => {
    const closeOuter = vi.fn();
    const closeInner = vi.fn();
    function NestedHarness({ inner }: { inner: boolean }) {
      const outerRef = useSuperadminPlatformShellLayoutDialogA11y(true, closeOuter);
      const innerRef = useSuperadminPlatformShellLayoutDialogA11y(inner, closeInner);
      return createElement('div', null,
        createElement('div', { ref: outerRef, role: 'dialog', 'aria-label': 'Outer' },
          createElement('button', { 'data-testid': 'outer-control' }, 'Outer control')),
        inner ? createElement('div', { ref: innerRef, role: 'dialog', 'aria-label': 'Inner' },
          createElement('button', { 'data-testid': 'inner-control' }, 'Inner control')) : null);
    }
    document.body.style.overflow = 'auto';
    const view = render(createElement(NestedHarness, { inner: false }));
    await waitFor(() => expect(screen.getByTestId('outer-control')).toHaveFocus());
    view.rerender(createElement(NestedHarness, { inner: true }));
    await waitFor(() => expect(screen.getByTestId('inner-control')).toHaveFocus());
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(closeInner).toHaveBeenCalledTimes(1);
    expect(closeOuter).not.toHaveBeenCalled();
    view.rerender(createElement(NestedHarness, { inner: false }));
    expect(document.body.style.overflow).toBe('hidden');
    expect(screen.getByTestId('outer-control')).toHaveFocus();
    view.unmount();
    expect(document.body.style.overflow).toBe('auto');
  });

  it('calls onClose on Escape', () => {
    const onClose = vi.fn();
    render(createElement(Harness, { open: true, onClose }));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('keeps focus inside when focus escapes the dialog', async () => {
    render(createElement(Harness, { open: true, onClose: vi.fn() }));
    screen.getByTestId('trigger').focus();
    await waitFor(() => expect(screen.getByTestId('first')).toHaveFocus());
  });

  it('skips aria-disabled controls when focusing initial dialog element', async () => {
    function AriaDisabledHarness() {
      const ref = useSuperadminPlatformShellLayoutDialogA11y(true);
      return createElement('div', { ref, role: 'dialog', 'aria-modal': 'true' },
        createElement('button', { type: 'button', 'aria-disabled': 'true', 'data-testid': 'aria-disabled-btn' }, 'Unavailable'),
        createElement('button', { type: 'button', 'data-testid': 'enabled-btn' }, 'Available'));
    }
    render(createElement(AriaDisabledHarness));
    await waitFor(() => expect(screen.getByTestId('enabled-btn')).toHaveFocus());
  });
});
