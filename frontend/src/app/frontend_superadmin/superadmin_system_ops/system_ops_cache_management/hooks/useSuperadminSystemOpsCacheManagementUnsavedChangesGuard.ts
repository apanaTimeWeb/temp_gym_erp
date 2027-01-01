'use client';
import { useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';

import { useConfirm } from '@/components/ui/Feedback/ConfirmProvider';



// RESPONSIBILITY: Blocks navigation while system_ops_overview forms have unsaved changes.
// DATA FLOW: formState.isDirty -> guard -> design-system confirmation -> continued or cancelled navigation.

/**
 * @description Prevents data loss for dirty system_ops_overview forms during browser exit, in-app link navigation, and back/forward navigation.
 * @dependencies Uses the approved ConfirmProvider for in-app navigation and the browser beforeunload contract for full-page exits.
 * @edge-case beforeunload must use the browser-native prompt because custom dialogs cannot intercept a tab/window close; in-app navigation uses the design-system dialog.
 */
export function useSuperadminSystemOpsCacheManagementUnsavedChangesGuard(
  isDirty: boolean,
  message?: string,
): void {
  const { confirm } = useConfirm();
  const t = useTranslations('superadmin_system_ops_cache_management');
  const resolvedMessage = message ?? t('ui.unsaved_changes_message');
  const router = useRouter();
  const acceptedHrefRef = useRef<string | null>(null);
  const handlingPopStateRef = useRef(false);

// EFFECT: Synchronizes the component state/effect side effect with its declared dependencies and cleans up the subscription or listener when the owner unmounts or dependencies change.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    acceptedHrefRef.current = window.location.href;
  }, []);

  useEffect(() => {
    if (!isDirty || typeof window === 'undefined' || typeof document === 'undefined') return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = resolvedMessage;
    };

    const confirmNavigation = async () => confirm({
      title: t('ui.unsaved_changes_title'),
      message: resolvedMessage,
      type: 'warning',
      confirmText: t('ui.leave_page'),
      cancelText: t('ui.stay_on_page'),
    }).catch(() => false);

    const parseSafeUrl = (rawHref: string, baseHref: string): URL | null => {
      try {
        return new URL(rawHref, baseHref);
      } catch {
        return null;
      }
    };

    const handleAnchorClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!(target instanceof HTMLAnchorElement)) return;
      if (target.target && target.target !== '_self') return;
      if (target.hasAttribute('download')) return;
      const url = parseSafeUrl(target.href, window.location.href);
      if (!url || url.origin !== window.location.origin || url.href === window.location.href) return;
      event.preventDefault();
      event.stopPropagation();
      void confirmNavigation().then((approved) => {
        if (!approved) return;
        const destination = `${url.pathname}${url.search}${url.hash}`;
        acceptedHrefRef.current = url.href;
        router.push(destination);
      });
    };

    const handlePopState = () => {
      if (handlingPopStateRef.current) return;
      handlingPopStateRef.current = true;
      const targetHref = window.location.href;
      const currentHref = acceptedHrefRef.current;
      window.history.forward();
      void confirmNavigation().then((approved) => {
        if (!approved) {
          if (currentHref) acceptedHrefRef.current = currentHref;
          return;
        }
        const targetUrl = parseSafeUrl(targetHref, window.location.origin);
        if (!targetUrl) return;
        acceptedHrefRef.current = targetHref;
        router.push(`${targetUrl.pathname}${targetUrl.search}${targetUrl.hash}`);
      }).finally(() => { handlingPopStateRef.current = false; });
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
