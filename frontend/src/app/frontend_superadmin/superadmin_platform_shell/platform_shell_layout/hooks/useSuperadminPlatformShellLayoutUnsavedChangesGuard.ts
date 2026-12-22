'use client';

// RESPONSIBILITY: Blocks browser and in-app navigation while Superadmin feature forms have unsaved changes.
// DATA FLOW: formState.isDirty -> guard -> ConfirmContext fail-closed confirmation -> continued or cancelled navigation.

import { useContext, useEffect, useRef } from 'react';

import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';

import { ConfirmContext } from '@/components/ui/Feedback/ConfirmProvider';

function parseSafeUrl(rawHref: string, base?: string): URL | null {
  try {
    return base ? new URL(rawHref, base) : new URL(rawHref);
  } catch {
    return null;
  }
}

/**
 * @description Guards dirty-form browser exits and same-origin route links; legacy popstate handling is best-effort, not complete traversal protection.
 * @dependencies Uses ConfirmContext directly (fail-closed when provider is missing) and the browser beforeunload contract for full-page exits.
 * @edge-case beforeunload uses the browser-native prompt; malformed anchor hrefs are ignored safely without throwing.
 */
export function useSuperadminPlatformShellLayoutUnsavedChangesGuard(
  isDirty: boolean,
  message?: string,
): void {
  // The host useConfirm fallback approves when its provider is missing. Do not
  // use that fallback for a data-loss guard; a missing provider means denial.
  const confirm = useContext(ConfirmContext)?.confirm;
  const t = useTranslations('SuperadminPlatformShellLayoutStyles');
  const resolvedMessage = message ?? t('ui.unsaved_changes_message');
  const router = useRouter();
  const acceptedHrefRef = useRef<string | null>(null);
  const popStateInFlightRef = useRef(false);
  const confirmationInFlightRef = useRef(false);

  // EFFECT INTENT: Record the initial URL as the last accepted location before dirty transitions occur.
  // EFFECT DEPENDENCIES: Empty array intentionally captures mount location once.
  useEffect(() => {
    acceptedHrefRef.current = window.location.href;
  }, []);

  // EFFECT INTENT: Register beforeunload, anchor click, and popstate guards while isDirty is true and clean up all listeners on unmount/clean state.
  // EFFECT DEPENDENCIES: Re-registers when dirty flag, confirm handler, localized message, router, or translator changes.
  useEffect(() => {
    if (!isDirty) return;
    let disposed = false;
    acceptedHrefRef.current = window.location.href;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = resolvedMessage;
    };

    const confirmNavigation = async () => confirm ? confirm({
      title: t('ui.unsaved_changes_title'),
      message: resolvedMessage,
      type: 'warning',
      confirmText: t('ui.leave_page'),
      cancelText: t('ui.stay_on_page'),
    }) : false;

    const handleAnchorClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!(target instanceof HTMLAnchorElement)) return;
      if (target.target && target.target !== '_self') return;
      if (target.hasAttribute('download')) return;
      const url = parseSafeUrl(target.href, window.location.href);
      const current = parseSafeUrl(window.location.href);
      if (!url || !current) return;
      if (url.origin !== current.origin || url.href === current.href) return;
      // Hash-only changes retain the current document and form; preserve native anchor behavior.
      if (url.pathname === current.pathname && url.search === current.search) return;
      event.preventDefault();
      event.stopPropagation();
      if (confirmationInFlightRef.current || popStateInFlightRef.current) return;
      confirmationInFlightRef.current = true;
      void confirmNavigation().then((approved) => {
        if (!approved || disposed) return;
        const destination = `${url.pathname}${url.search}${url.hash}`;
        acceptedHrefRef.current = url.href;
        router.push(destination);
      }).catch(() => { /* Failed confirmation must never navigate. */ }).finally(() => {
        confirmationInFlightRef.current = false;
      });
    };

    const handlePopState = () => {
      if (popStateInFlightRef.current || confirmationInFlightRef.current) return;
      popStateInFlightRef.current = true;
      const targetHref = window.location.href;
      const currentHref = acceptedHrefRef.current;
      // A same-document fragment change does not discard the form.
      if (currentHref) {
        const targetUrl = parseSafeUrl(targetHref);
        const currentUrl = parseSafeUrl(currentHref);
        if (targetUrl && currentUrl && targetUrl.href !== currentUrl.href && targetUrl.origin === currentUrl.origin && targetUrl.pathname === currentUrl.pathname && targetUrl.search === currentUrl.search) {
          acceptedHrefRef.current = targetHref;
          popStateInFlightRef.current = false;
          return;
        }
      }
      // Legacy Back compensation only. The History API does not reveal direction;
      // complete traversal protection needs a host navigation integration contract.
      window.history.forward();
      void confirmNavigation().then((approved) => {
        if (disposed) return;
        if (!approved) { if (currentHref) acceptedHrefRef.current = currentHref; return; }
        const targetUrl = parseSafeUrl(targetHref, window.location.origin);
        if (!targetUrl) return;
        acceptedHrefRef.current = targetHref;
        router.push(`${targetUrl.pathname}${targetUrl.search}${targetUrl.hash}`);
      }).catch(() => { /* Failed confirmation must never navigate. */ }).finally(() => {
        popStateInFlightRef.current = false;
      });
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('click', handleAnchorClick, true);
    window.addEventListener('popstate', handlePopState);

    return () => {
      disposed = true;
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('click', handleAnchorClick, true);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [confirm, isDirty, resolvedMessage, router, t]);
}
