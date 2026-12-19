'use client';

import { useEffect, useRef } from 'react';

import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';

import { useConfirm } from '@/components/ui/Feedback/ConfirmProvider';

// RESPONSIBILITY: Blocks navigation while profile_overview forms have unsaved changes.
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
 * @description Prevents data loss for dirty profile_overview forms during browser exit, in-app link navigation, and back/forward navigation.
 * @dependencies Uses the approved ConfirmProvider for in-app navigation and the browser beforeunload contract for full-page exits.
 * @edge-case beforeunload uses the browser-native prompt; malformed/non-http URLs and rejected confirm dialogs fail safely without unhandled rejections.
 */
export function useSuperadminAccountProfileOverviewUnsavedChangesGuard(
  isDirty: boolean,
  message?: string,
): void {
  const { confirm } = useConfirm();
  const t = useTranslations('superadmin_account_profile_overview');
  const resolvedMessage = message ?? t('ui.unsaved_changes_message');
  const router = useRouter();
  const acceptedHrefRef = useRef<string | null>(null);
  const handlingPopStateRef = useRef(false);

  // EFFECT: Capture initial location href for restoring cancelled back/forward navigations.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    acceptedHrefRef.current = window.location.href;
  }, []);

  // EFFECT: Register beforeunload, anchor-click, and popstate guards while the form has unsaved edits.
  useEffect(() => {
    if (!isDirty || typeof window === 'undefined') return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = resolvedMessage;
    };

    const confirmNavigation = async () =>
      confirm({
        title: t('ui.unsaved_changes_title'),
        message: resolvedMessage,
        type: 'warning',
        confirmText: t('ui.leave_page'),
        cancelText: t('ui.stay_on_page'),
      });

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
        .catch(() => {
          // Fail closed: keep user on the dirty page when confirmation rejects.
        });
    };

    const handlePopState = () => {
      // A history.forward() issued here can emit a second popstate. Keep this
      // feature-local single-flight guard active until the user decision settles.
      if (handlingPopStateRef.current) return;
      handlingPopStateRef.current = true;
      const targetHref = window.location.href;
      const currentHref = acceptedHrefRef.current;
      window.history.forward();
      void confirmNavigation()
        .then((approved) => {
          if (approved) {
            const targetUrl = parseSafeHttpUrl(targetHref, window.location.origin);
            if (!targetUrl || targetUrl.origin !== window.location.origin) return;
            acceptedHrefRef.current = targetUrl.href;
            router.push(`${targetUrl.pathname}${targetUrl.search}${targetUrl.hash}`);
          } else if (currentHref) {
            acceptedHrefRef.current = currentHref;
          }
        })
        .catch(() => {
          if (currentHref) acceptedHrefRef.current = currentHref;
        })
        .finally(() => {
          handlingPopStateRef.current = false;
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
