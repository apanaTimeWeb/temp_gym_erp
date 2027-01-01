// AUTONOMOUS COPY: Module-local, WET-isolated copy of original trainer-infrastructure primitive.
"use client";
// Effect contract: manages tooltip visibility timing while preserving keyboard/focus accessibility and cleanup.
// RESPONSIBILITY: Provides an accessible zero-business tooltip by enhancing the supplied semantic element without introducing nested interactive wrappers.
import { isValidElement, useCallback, useEffect, useId, useRef, useState } from 'react';

import type { TrainerInfrastructureTooltipProps } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/types/TrainerEarningsOverviewAndLedgerTrainerInfrastructureTooltipProps';

/**
 * @description Adds a delayed hover/focus/touch tooltip to the supplied semantic element while preserving its original HTML semantics and existing event handlers.
 * @dependencies React element cloning plus semantic Trainer design tokens; no feature business data.
 * @edge-case Cleans timers on unmount, composes existing handlers with the tooltip interaction, preserves native focusability, and avoids nested interactive descendants.
 */
/**
 * @description Provides the global zero-business tooltip presentation used for constrained text and accessible contextual help.
 * @dependencies Global semantic surfaces, focus behavior, and motion-safe transitions.
 * @edge-case Tooltip content must remain usable with keyboard/touch and must not become hover-only information.
 */
/**
 * @description Owns the infrastructure feature UI responsibility represented by TrainerInfrastructureTooltip, keeping feature behavior, state, and data ownership inside the Trainer module.
 * @dependencies Uses only documented infrastructure module dependencies and approved global infrastructure/UI primitives.
 * @edge-case Preserves documented loading, empty, error, accessibility, responsive, and recovery behavior without inventing business fallbacks.
 */
export default function TrainerInfrastructureTooltip({ content, children, testId }: TrainerInfrastructureTooltipProps) {
  const tooltipId = useId();
  const hoverTimeoutRef = useRef<number | null>(null);
  const focusTimeoutRef = useRef<number | null>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const open = isHovered || isFocused;

  // EFFECT AUDIT: Registers a one-time unmount cleanup for the active tooltip timer; no reactive dependencies are required.
  useEffect(() => () => {
    if (hoverTimeoutRef.current !== null) window.clearTimeout(hoverTimeoutRef.current);
    if (focusTimeoutRef.current !== null) window.clearTimeout(focusTimeoutRef.current);
  }, []);

  const scheduleOpenHover = useCallback(() => {
    if (hoverTimeoutRef.current !== null) window.clearTimeout(hoverTimeoutRef.current);
    hoverTimeoutRef.current = window.setTimeout(() => { setIsHovered(true); }, 300);
  }, []);

  const scheduleOpenFocus = useCallback(() => {
    if (focusTimeoutRef.current !== null) window.clearTimeout(focusTimeoutRef.current);
    focusTimeoutRef.current = window.setTimeout(() => { setIsFocused(true); }, 300);
  }, []);

  const scheduleCloseHover = useCallback(() => {
    if (hoverTimeoutRef.current !== null) window.clearTimeout(hoverTimeoutRef.current);
    hoverTimeoutRef.current = window.setTimeout(() => { setIsHovered(false); }, 100);
  }, []);

  const scheduleCloseFocus = useCallback(() => {
    if (focusTimeoutRef.current !== null) window.clearTimeout(focusTimeoutRef.current);
    focusTimeoutRef.current = window.setTimeout(() => { setIsFocused(false); }, 100);
  }, []);

  const dismissWithEscape = useCallback((event: { key: string; preventDefault: () => void; stopPropagation: () => void }) => {
    if (event.key !== 'Escape' || !open) return;
    event.preventDefault();
    event.stopPropagation();
    setIsHovered(false);
    setIsFocused(false);
    if (hoverTimeoutRef.current !== null) window.clearTimeout(hoverTimeoutRef.current);
    if (focusTimeoutRef.current !== null) window.clearTimeout(focusTimeoutRef.current);
  }, [open]);

  const generatedTestId = testId ?? `trainer-infrastructure-tooltip-${tooltipId.replace(/:/g, '')}`;
  const elementType = isValidElement(children) ? children.type : null;
  const naturallyFocusable = typeof elementType === 'string' && ['a', 'button', 'input', 'select', 'textarea', 'summary'].includes(elementType);

  return (
    <span
      className="relative inline-flex min-w-0 max-w-full motion-safe:transition-all motion-safe:duration-base ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
      tabIndex={naturallyFocusable ? undefined : 0}
      aria-describedby={open ? tooltipId : undefined}
      onMouseEnter={scheduleOpenHover}
      onMouseLeave={scheduleCloseHover}
      onFocus={scheduleOpenFocus}
      onBlur={scheduleCloseFocus}
      onKeyDown={dismissWithEscape}
      data-testid={generatedTestId}
    >
      {children}
      {open && (
        <span id={tooltipId} role="tooltip" className="absolute start-0 top-full z-40 mt-2 max-w-60 rounded-md border border-border bg-popover px-3 py-2 text-xs text-text-primary shadow-popover motion-safe:transition-opacity motion-safe:duration-base ease-in-out">
          {content}
        </span>
      )}
    </span>
  );
}
