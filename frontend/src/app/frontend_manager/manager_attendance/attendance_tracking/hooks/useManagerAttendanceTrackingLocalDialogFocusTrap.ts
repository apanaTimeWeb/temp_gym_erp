// DATA FLOW: Dialog open state + dialog ref → useManagerAttendanceTrackingLocalDialogFocusTrap → keyboard focus lifecycle.
'use client';

import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

const openDialogs: HTMLElement[] = [];
let originalBodyOverflow = '';

export interface ManagerAttendanceTrackingDialogFocusTrapOptions {
  dialogRef: RefObject<HTMLElement | null>;
  isOpen: boolean;
  onClose: () => void;
}

/**
 * @description Keeps keyboard focus inside an open Attendance dialog, closes on Escape, focuses the first usable control, and restores focus to the trigger.
 * @dependencies React browser focus APIs only (module-local WET implementation for zero cross-module coupling).
 * @edge-case Safely skips focus restoration if the triggering node is disconnected.
 */
export function useManagerAttendanceTrackingLocalDialogFocusTrap({
  dialogRef,
  isOpen,
  onClose,
}: ManagerAttendanceTrackingDialogFocusTrapOptions): void {
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);

  // EFFECT: Keep latest close callback available inside keydown listeners without re-registering the trap.
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // EFFECT: Install and clean up focus trap and Escape handler strictly tied to open state and dialog element.
  useEffect(() => {
    if (!isOpen) return undefined;
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    if (openDialogs.length === 0) {
      originalBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    openDialogs.push(dialog);
    const isTopDialog = () => openDialogs[openDialogs.length - 1] === dialog;
    restoreFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusableSelector = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const originalTabIndex = dialog.getAttribute('tabindex');

    const getFocusable = () =>
      Array.from(dialog.querySelectorAll<HTMLElement>(focusableSelector)).filter((element) => {
        const style = window.getComputedStyle(element);
        return style.display !== 'none' && style.visibility !== 'hidden' && !element.hasAttribute('hidden');
      });

    const focusFirstElement = (): void => {
      if (!isTopDialog()) return;
      if (document.activeElement && dialog.contains(document.activeElement) && document.activeElement !== dialog) {
        return;
      }
      const first = getFocusable()[0];
      if (first) first.focus();
      else {
        if (!dialog.hasAttribute('tabindex')) dialog.tabIndex = -1;
        dialog.focus();
      }
    };

    const handleFocusIn = (event: FocusEvent): void => {
      if (isTopDialog() && event.target instanceof Node && !dialog.contains(event.target)) {
        focusFirstElement();
      }
    };

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (!isTopDialog()) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = getFocusable();
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };

    dialog.addEventListener('keydown', handleKeyDown);
    document.addEventListener('focusin', handleFocusIn, true);
    const focusTimer = window.setTimeout(focusFirstElement, 0);

    return () => {
      const wasTop = isTopDialog();
      const index = openDialogs.lastIndexOf(dialog);
      if (index >= 0) openDialogs.splice(index, 1);
      if (openDialogs.length === 0) document.body.style.overflow = originalBodyOverflow;
      window.clearTimeout(focusTimer);
      dialog.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('focusin', handleFocusIn, true);
      if (originalTabIndex === null) dialog.removeAttribute('tabindex');
      else dialog.setAttribute('tabindex', originalTabIndex);
      if (wasTop && restoreFocusRef.current?.isConnected) restoreFocusRef.current.focus();
    };
  }, [dialogRef, isOpen]);
}
