// AUTONOMOUS COPY: Module-local, WET-isolated copy of original trainer-infrastructure primitive.
"use client";
// RESPONSIBILITY: Provides an accessible zero-business tooltip around trigger content without cloneElement ref mutations.
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import type { TrainerInfrastructureTooltipProps } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/types/TrainerMembersDirectoryAndProfileTrainerInfrastructureTooltipProps';

/**
 * Adds a delayed hover/focus tooltip to the supplied element using semantic tokens and keyboard Escape dismissal.
 */
export default function TrainerInfrastructureTooltip({ content, children, testId }: TrainerInfrastructureTooltipProps) {
  const tooltipId = useId();
  const hoverTimeoutRef = useRef<number | null>(null);
  const focusTimeoutRef = useRef<number | null>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const open = isHovered || isFocused;

  // EFFECT AUDIT: Clears any pending tooltip timers on unmount cleanly.
  useEffect(() => () => {
    if (hoverTimeoutRef.current !== null) window.clearTimeout(hoverTimeoutRef.current);
    if (focusTimeoutRef.current !== null) window.clearTimeout(focusTimeoutRef.current);
  }, []);

  const scheduleOpen = useCallback((modality: 'hover' | 'focus') => {
    if (modality === 'hover') {
      if (hoverTimeoutRef.current !== null) window.clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = window.setTimeout(() => setIsHovered(true), 300);
    } else {
      if (focusTimeoutRef.current !== null) window.clearTimeout(focusTimeoutRef.current);
      focusTimeoutRef.current = window.setTimeout(() => setIsFocused(true), 300);
    }
  }, []);

  const scheduleClose = useCallback((modality: 'hover' | 'focus') => {
    if (modality === 'hover') {
      if (hoverTimeoutRef.current !== null) window.clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = window.setTimeout(() => setIsHovered(false), 100);
    } else {
      if (focusTimeoutRef.current !== null) window.clearTimeout(focusTimeoutRef.current);
      focusTimeoutRef.current = window.setTimeout(() => setIsFocused(false), 100);
    }
  }, []);

  const dismissWithEscape = useCallback((event: KeyboardEvent<HTMLSpanElement>) => {
    if (event.key !== 'Escape' || !open) return;
    event.preventDefault();
    event.stopPropagation();
    setIsHovered(false);
    setIsFocused(false);
    if (hoverTimeoutRef.current !== null) window.clearTimeout(hoverTimeoutRef.current);
    if (focusTimeoutRef.current !== null) window.clearTimeout(focusTimeoutRef.current);
  }, [open]);

  const generatedTestId = testId ?? `trainer-infrastructure-tooltip-${tooltipId.replace(/:/g, '')}`;

  return (
    <span
      className="relative inline-flex min-w-0 max-w-full motion-safe:transition-all motion-safe:duration-base ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
      tabIndex={0}
      aria-describedby={open ? tooltipId : undefined}
      onMouseEnter={() => scheduleOpen('hover')}
      onMouseLeave={() => scheduleClose('hover')}
      onFocus={() => scheduleOpen('focus')}
      onBlur={() => scheduleClose('focus')}
      onKeyDown={dismissWithEscape}
      data-testid={generatedTestId}
    >
      {children}
      {open && (
        <span
          id={tooltipId}
          role="tooltip"
          className="absolute start-0 top-full z-40 mt-2 max-w-60 rounded-md border border-border bg-popover px-3 py-2 text-xs text-text-primary shadow-popover motion-safe:transition-opacity motion-safe:duration-base ease-in-out"
        >
          {content}
        </span>
      )}
    </span>
  );
}
