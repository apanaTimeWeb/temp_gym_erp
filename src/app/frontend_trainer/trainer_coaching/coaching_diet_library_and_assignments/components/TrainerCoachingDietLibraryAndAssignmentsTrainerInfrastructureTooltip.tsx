// AUTONOMOUS COPY: Module-local, WET-isolated copy of original trainer-infrastructure primitive.
"use client";
// RESPONSIBILITY: Accessible zero-business tooltip supporting keyboard focus, hover, and Escape dismissal.
import { useEffect, useId, useRef, useState } from 'react';
import type { TrainerInfrastructureTooltipProps } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/types/TrainerCoachingDietLibraryAndAssignmentsTrainerInfrastructureTooltipProps';

/** Adds delayed hover/focus tooltip display with Escape dismissal and timer cleanup. */
export default function TrainerInfrastructureTooltip({ content, children, testId }: TrainerInfrastructureTooltipProps) {
  const tooltipId = useId();
  const hoverTimeoutRef = useRef<number | null>(null);
  const focusTimeoutRef = useRef<number | null>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const open = isHovered || isFocused;

  // Effect contract: clean up active tooltip timers on unmount.
  useEffect(() => () => {
    if (hoverTimeoutRef.current !== null) window.clearTimeout(hoverTimeoutRef.current);
    if (focusTimeoutRef.current !== null) window.clearTimeout(focusTimeoutRef.current);
  }, []);

  const scheduleOpen = (modality: 'hover' | 'focus') => {
    const timerRef = modality === 'hover' ? hoverTimeoutRef : focusTimeoutRef;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      if (modality === 'hover') setIsHovered(true);
      else setIsFocused(true);
    }, 300);
  };

  const scheduleClose = (modality: 'hover' | 'focus') => {
    const timerRef = modality === 'hover' ? hoverTimeoutRef : focusTimeoutRef;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      if (modality === 'hover') setIsHovered(false);
      else setIsFocused(false);
    }, 100);
  };

  const dismissWithEscape = (event: { key: string; preventDefault: () => void; stopPropagation: () => void }) => {
    if (event.key !== 'Escape' || !open) return;
    event.preventDefault();
    event.stopPropagation();
    setIsHovered(false);
    setIsFocused(false);
    if (hoverTimeoutRef.current !== null) window.clearTimeout(hoverTimeoutRef.current);
    if (focusTimeoutRef.current !== null) window.clearTimeout(focusTimeoutRef.current);
  };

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
