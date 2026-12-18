"use client";
// RESPONSIBILITY: Traps keyboard focus within an open dialog, handles Escape dismissal, and restores trigger focus on close.
// DATA FLOW: Modal open state + container ref -> document keydown listener -> Tab cycling & Escape callback.
import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface UseTrainerEarningsDialogFocusTrapOptions {
  isOpen: boolean;
  dialogRef: RefObject<HTMLElement | null>;
  onEscape: () => void;
  disabled?: boolean;
}

/**
 * Traps Tab/Shift+Tab focus inside an open modal and restores the previously focused trigger on close.
 */
export function useTrainerEarningsOverviewAndLedgerDialogFocusTrap({
  isOpen,
  dialogRef,
  onEscape,
  disabled = false,
}: UseTrainerEarningsDialogFocusTrapOptions): void {
  const onEscapeRef = useRef(onEscape);
  const disabledRef = useRef(disabled);

  useEffect(() => {
    onEscapeRef.current = onEscape;
    disabledRef.current = disabled;
  }, [onEscape, disabled]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const firstFocusable = dialogRef.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
    (firstFocusable ?? dialogRef.current)?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (!disabledRef.current) {
          event.preventDefault();
          onEscapeRef.current();
        }
        return;
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      );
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
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [dialogRef, isOpen]);
}
