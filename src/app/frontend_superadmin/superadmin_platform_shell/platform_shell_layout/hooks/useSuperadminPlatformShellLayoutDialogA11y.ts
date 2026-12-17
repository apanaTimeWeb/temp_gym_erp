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
 * Keeps an open Superadmin dialog keyboard-safe and restores focus when it closes.
 * @description Traps Tab focus inside the dialog, closes dismissible dialogs with Escape, and locks page scrolling.
 * @dependencies Uses only browser focus APIs and React refs; no feature business state is owned here.
 * @edge-case Ignores disabled/unfocusable controls, restores the previously focused trigger, and safely handles an unmounted dialog.
 */
// DATA FLOW: Feature/API/query inputs → useSuperadminPlatformShellLayoutDialogA11y → owning feature view/components.
/**
 * @description Owns the feature-local superadmin layout dialog a11y responsibility and keeps implementation state outside presentation components.
 * @dependencies Uses only approved feature-owned APIs/hooks/state plus explicitly approved application infrastructure.
 * @edge-case Preserves loading, error, retry, cancellation, and repeated-action behavior without leaking business state into sibling modules.
 */
export function useSuperadminPlatformShellLayoutDialogA11y(
  open: boolean,
  onClose?: () => void,
): RefObject<HTMLDivElement | null> {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  // EFFECT INTENT: Install and remove dialog keyboard/focus listeners while the owning dialog is open.
// EFFECT: Synchronizes the component state/effect side effect with its declared dependencies and cleans up the subscription or listener when the owner unmounts or dependencies change.
useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

// EFFECT: Synchronizes the component state/effect side effect with its declared dependencies and cleans up the subscription or listener when the owner unmounts or dependencies change.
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
      if (element.tabIndex < 0 || element.matches(':disabled') || element.closest('[hidden], [inert], [aria-hidden="true"]')) return false;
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
