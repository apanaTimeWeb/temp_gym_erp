'use client';

import { useEffect, useRef } from 'react';

import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';

import { useConfirm } from '@/components/ui/Feedback/ConfirmProvider';

// RESPONSIBILITY: Blocks navigation while messaging_center forms have unsaved changes.
// DATA FLOW: formState.isDirty -> guard -> design-system confirmation -> continued or cancelled navigation.

function parseSafeHttpUrl(rawHref: string, baseHref: string): URL | null {
  try {
    const parsed = new URL(rawHref, baseHref);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed;
  } catch {
    return null;
  }
}

/**
 * @description Prevents data loss for dirty messaging_center forms during browser exit, in-app link navigation, and back/forward navigation.
 * @dependencies Uses the approved ConfirmProvider for in-app navigation and the browser beforeunload contract for full-page exits.
 * @edge-case SSR-safe window/document checks, safe HTTP URL parsing, and fail-closed confirm rejection handling.
 */
export function useSuperadminCommunicationMessagingCenterUnsavedChangesGuard(
  isDirty: boolean,
  message?: string,
): void {
  const { confirm } = useConfirm();
  const t = useTranslations('superadmin_communication_messaging');
  const resolvedMessage = message ?? t('ui.unsaved_changes_message');
  const router = useRouter();
  const acceptedHrefRef = useRef<string | null>(null);
  const popStateInFlightRef = useRef(false);

  // EFFECT: Tracks accepted location href once mounted on the client.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    acceptedHrefRef.current = window.location.href;
  }, []);

  // EFFECT: Installs exit, anchor click, and popstate guards while dirty; cleans up on unmount or clean state.
  useEffect(() => {
    if (!isDirty || typeof window === 'undefined' || typeof document === 'undefined') return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = resolvedMessage;
    };

    const confirmNavigation = async (): Promise<boolean> => {
      try {
        return await confirm({
          title: t('ui.unsaved_changes_title'),
          message: resolvedMessage,
          type: 'warning',
          confirmText: t('ui.leave_page'),
          cancelText: t('ui.stay_on_page'),
        });
      } catch {
        return false;
      }
    };

    const handleAnchorClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!(target instanceof HTMLAnchorElement)) return;
      if (target.target && target.target !== '_self') return;
      if (target.hasAttribute('download')) return;
      const url = parseSafeHttpUrl(target.href, window.location.href);
      if (!url || url.origin !== window.location.origin || url.href === window.location.href) return;
      event.preventDefault();
      event.stopPropagation();
      void confirmNavigation()
        .then((approved) => {
          if (!approved) return;
          const destination = `${url.pathname}${url.search}${url.hash}`;
          acceptedHrefRef.current = url.href;
          router.push(destination);
        })
        .catch(() => false);
    };

    const handlePopState = () => {
      if (popStateInFlightRef.current) return;
      popStateInFlightRef.current = true;
      const targetHref = window.location.href;
      const currentHref = acceptedHrefRef.current;
      window.history.forward();
      void confirmNavigation()
        .then((approved) => {
          if (!approved) {
            if (currentHref) acceptedHrefRef.current = currentHref;
            return;
          }
          const targetUrl = parseSafeHttpUrl(targetHref, window.location.origin);
          if (!targetUrl) return;
          acceptedHrefRef.current = targetHref;
          router.push(`${targetUrl.pathname}${targetUrl.search}${targetUrl.hash}`);
        })
        .catch(() => false)
        .finally(() => {
          popStateInFlightRef.current = false;
        });
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('click', handleAnchorClick, true);
    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('click', handleAnchorClick, true);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [confirm, isDirty, resolvedMessage, router, t]);
}
