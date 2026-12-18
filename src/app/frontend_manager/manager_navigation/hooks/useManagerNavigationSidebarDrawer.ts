// RESPONSIBILITY: Owns viewport detection, global toggle-sidebar subscription, mobile drawer focus-trap, Escape close, body scroll lock, and route-change drawer close for ManagerNavigationSidebar.
'use client';

import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';

interface UseManagerNavigationSidebarDrawerOptions {
  asideRef: RefObject<HTMLElement | null>;
  pathname: string;
  isCollapsed: boolean;
  setIsCollapsed: (v: boolean) => void;
  isMobileOpen: boolean;
  setIsMobileOpen: (v: boolean) => void;
}

export function useManagerNavigationSidebarDrawer({
  asideRef,
  pathname,
  isCollapsed,
  setIsCollapsed,
  isMobileOpen,
  setIsMobileOpen,
}: UseManagerNavigationSidebarDrawerOptions): boolean {
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const previousMobileFocusRef = useRef<HTMLElement | null>(null);
  const prevMobilePathnameRef = useRef(pathname);

  useEffect(() => {
    const updateViewport = () => {
      const isMobile = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(max-width: 767px)').matches
        : (typeof window !== 'undefined' ? window.innerWidth < 768 : false);
      setIsMobileViewport(isMobile);
      if (!isMobile) setIsMobileOpen(false);
    };
    updateViewport();
    window.addEventListener('resize', updateViewport);
    return () => window.removeEventListener('resize', updateViewport);
  }, [setIsMobileOpen]);

  useEffect(() => {
    const handleToggle = () => {
      if (window.innerWidth < 768) {
        if (!isMobileOpen) previousMobileFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        setIsMobileOpen(!isMobileOpen);
      } else {
        setIsCollapsed(!isCollapsed);
      }
    };
    window.addEventListener('toggle-sidebar', handleToggle);
    return () => window.removeEventListener('toggle-sidebar', handleToggle);
  }, [isCollapsed, setIsCollapsed, isMobileOpen, setIsMobileOpen]);

  useEffect(() => {
    if (!isMobileOpen) return undefined;
    previousMobileFocusRef.current ??= document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusableSelector = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex="0"]';
    asideRef.current?.querySelector<HTMLElement>(focusableSelector)?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsMobileOpen(false);
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = Array.from(asideRef.current?.querySelectorAll<HTMLElement>(focusableSelector) ?? []);
      if (!focusable.length) return;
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
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      const trigger = previousMobileFocusRef.current;
      previousMobileFocusRef.current = null;
      window.requestAnimationFrame(() => {
        if (trigger?.isConnected) trigger.focus({ preventScroll: true });
      });
    };
  }, [asideRef, isMobileOpen, setIsMobileOpen]);

  useEffect(() => {
    if (prevMobilePathnameRef.current !== pathname) {
      prevMobilePathnameRef.current = pathname;
      if (isMobileOpen) setIsMobileOpen(false);
    }
  }, [pathname, isMobileOpen, setIsMobileOpen]);

  return isMobileViewport;
}
