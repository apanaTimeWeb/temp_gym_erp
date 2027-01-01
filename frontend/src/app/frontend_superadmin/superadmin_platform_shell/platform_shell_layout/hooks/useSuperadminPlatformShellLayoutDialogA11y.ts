'use client';
import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

// Zero-business dialog lifecycle; only the topmost mounted dialog owns focus.
const activeDialogs: HTMLDivElement[] = [];
let initialBodyOverflow: string | undefined;

function isTopDialog(dialog: HTMLDivElement): boolean {
  return activeDialogs.at(-1) === dialog;
}

/**
 * @description Keeps an open Superadmin dialog keyboard-safe (Tab trap, Escape dismissal, scroll lock) and restores focus on close.
 * @dependencies Uses only browser focus APIs and React refs; no feature business state is owned here.
 * @edge-case Ignores disabled, aria-disabled, hidden, inert, and aria-hidden controls; only the topmost registered dialog owns focus and scroll lock.
 */
// DATA FLOW: Dialog open/onClose props -> useSuperadminPlatformShellLayoutDialogA11y -> owning dialog element ref.
export function useSuperadminPlatformShellLayoutDialogA11y(
  open: boolean,
  onClose?: () => void,
): RefObject<HTMLDivElement | null> {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  // EFFECT INTENT: Keep latest onClose callback without restarting focus trap/scroll lock lifecycle.
  // EFFECT DEPENDENCIES: Re-runs only when the caller changes onClose identity.
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // EFFECT INTENT: Register topmost dialog focus trap, Escape listener, and body scroll lock while open; restore safely on close.
  // EFFECT DEPENDENCIES: Re-runs only when open transitions between false and true.
  useEffect(() => {
    if (!open) return;

    const dialog = dialogRef.current;
    if (!dialog) return;
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const originalTabIndex = dialog.getAttribute('tabindex');
    if (activeDialogs.length === 0) initialBodyOverflow = document.body.style.overflow;
    activeDialogs.push(dialog);
    document.body.style.overflow = 'hidden';
    if (originalTabIndex === null) dialog.tabIndex = -1;

    const getFocusable = (): HTMLElement[] => Array.from(dialog.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )).filter((element) => {
      if (
        element.tabIndex < 0 ||
        element.matches(':disabled') ||
        element.getAttribute('aria-disabled') === 'true' ||
        element.closest('[hidden], [inert], [aria-hidden="true"]')
      ) return false;
      const style = window.getComputedStyle(element);
      return style.display !== 'none' && style.visibility !== 'hidden';
    });

    const focusInitial = () => {
      if (!isTopDialog(dialog) || !dialog.isConnected) return;
      const controls = getFocusable();
      const target = controls.find((element) => element.dataset.autofocus === 'true') ?? controls[0] ?? dialog;
      target.focus();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isTopDialog(dialog) || event.defaultPrevented) return;
      if (event.key === 'Escape') {
        if (onCloseRef.current) {
          event.preventDefault();
          onCloseRef.current();
        }
        return;
      }

      if (event.key !== 'Tab') return;
      const focusable = getFocusable();
      if (focusable.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (!dialog.contains(active) || active === dialog) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      } else if (event.shiftKey && active === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first?.focus();
      }
    };

    const handleFocusIn = (event: FocusEvent) => {
      if (isTopDialog(dialog) && (!(event.target instanceof Node) || !dialog.contains(event.target))) focusInitial();
    };
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('focusin', handleFocusIn);
    const frame = window.requestAnimationFrame(focusInitial);

    return () => {
      const wasTop = isTopDialog(dialog);
      const index = activeDialogs.lastIndexOf(dialog);
      if (index >= 0) activeDialogs.splice(index, 1);
      if (activeDialogs.length === 0) {
        document.body.style.overflow = initialBodyOverflow ?? '';
        initialBodyOverflow = undefined;
      }
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('focusin', handleFocusIn);
      window.cancelAnimationFrame(frame);
      if (originalTabIndex === null) dialog.removeAttribute('tabindex');
      const remainingDialog = activeDialogs.at(-1);
      if (wasTop) {
        const previous = previousFocusRef.current;
        if (previous?.isConnected && (!remainingDialog || remainingDialog.contains(previous))) previous.focus();
        else if (remainingDialog?.isConnected) remainingDialog.focus();
      }
      previousFocusRef.current = null;
    };
  }, [open]);

  return dialogRef;
}
