"use client";
// RESPONSIBILITY: Traps keyboard focus, handles Escape dismissal, restores prior focus, and locks body scroll for attendance dialogs.
// DATA FLOW: modal open/submit state + dialogRef → document keydown & body overflow → restored trigger focus on unmount.

import { useEffect, useRef, type RefObject } from 'react';

interface ModalFocusTrapOptions {
  isOpen: boolean;
  isSubmitting: boolean;
  dialogRef: RefObject<HTMLElement | null>;
  initialFocusRef?: RefObject<HTMLElement | null>;
  onRequestClose: () => void;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * @description Provides WCAG 2.2 AA dialog focus containment, Escape close handling, focus restoration, and body scroll locking.
 * @edge-case Ignores Escape dismissal while a mutation is pending so in-flight requests are not orphaned.
 */
export function useAdminAttendanceDashboardModalFocus({
  isOpen,
  isSubmitting,
  dialogRef,
  initialFocusRef,
  onRequestClose,
}: ModalFocusTrapOptions): void {
  const previousFocusRef = useRef<HTMLElement | null>(null);

  // EFFECT: Capture trigger element, lock body scroll, trap Tab focus, handle Escape, and restore focus on close.
  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    initialFocusRef?.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        event.preventDefault();
        onRequestClose();
        return;
      }
      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
        if (focusable.length === 0) return;
        const first = focusable[0]!;
        const last = focusable[focusable.length - 1]!;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus();
    };
  }, [dialogRef, initialFocusRef, isOpen, isSubmitting, onRequestClose]);
}
