'use client';
// DATA FLOW: Dirty state + mutation pending flag -> browser/navigation/tab listeners -> unsaved confirmation modal -> stay or discard.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { TRAINER_MEMBERS_TRAINER_NOTES_ROUTES } from '@/app/frontend_trainer/trainer_members/members_trainer_notes/config/trainer_members_trainer_notes.url_config';
import type { TrainerMembersTrainerNotesNavigateEvent } from '@/app/frontend_trainer/trainer_members/members_trainer_notes/types/TrainerMembersMembersTrainerNotesAuxiliaryTypes';

/** Guards dirty draft/inline edits against accidental browser, Next.js route, or member-switch navigation. */
export function useTrainerMembersTrainerNotesUnsavedGuard(isBlocked: boolean) {
  const router = useRouter();
  const [confirmNavigation, setConfirmNavigation] = useState(false);
  const [pendingDestination, setPendingDestination] = useState<string>(TRAINER_MEMBERS_TRAINER_NOTES_ROUTES.DIRECTORY);
  const pendingNavigation = useRef<{ url: string; traversalKey?: string } | null>(null);
  const allowedDestination = useRef<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isBlocked) return undefined;
    const warnBeforeClose = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warnBeforeClose);
    return () => window.removeEventListener('beforeunload', warnBeforeClose);
  }, [isBlocked]);

  useEffect(() => {
    if (!isBlocked) {
      allowedDestination.current = null;
      return undefined;
    }
    const currentUrl = window.location.href;
    const currentHistoryState = window.history.state as unknown;
    const navigation = (window as Window & { navigation?: EventTarget & { traverseTo?: (key: string) => Promise<unknown> } }).navigation;

    const interceptLink = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!(anchor instanceof HTMLAnchorElement) || anchor.download || (anchor.target && anchor.target !== '_self')) return;
      if (anchor.origin !== window.location.origin) return;
      const destination = new URL(anchor.href);
      const current = new URL(window.location.href);
      if (destination.pathname === current.pathname && destination.search === current.search && destination.hash === current.hash) return;
      event.preventDefault();
      event.stopPropagation();
      pendingNavigation.current = { url: destination.href };
      setPendingDestination(`${destination.pathname}${destination.search}${destination.hash}`);
      setConfirmNavigation(true);
    };

    const interceptNavigation = (native: Event) => {
      const event = native as TrainerMembersTrainerNotesNavigateEvent;
      if (!event.cancelable || !event.canIntercept || !event.destination?.url) return;
      const destination = new URL(event.destination.url);
      if (destination.origin !== window.location.origin || destination.href === window.location.href) return;
      if (allowedDestination.current === destination.href) {
        allowedDestination.current = null;
        return;
      }
      native.preventDefault();
      pendingNavigation.current = {
        url: destination.href,
        traversalKey: event.navigationType === 'traverse' ? event.destination.key : undefined,
      };
      setPendingDestination(`${destination.pathname}${destination.search}${destination.hash}`);
      setConfirmNavigation(true);
    };

    const interceptPopState = () => {
      if (navigation || window.location.href === currentUrl) return;
      const destination = new URL(window.location.href);
      window.history.pushState(currentHistoryState, '', currentUrl);
      pendingNavigation.current = { url: destination.href };
      setPendingDestination(`${destination.pathname}${destination.search}${destination.hash}`);
      setConfirmNavigation(true);
    };

    document.addEventListener('click', interceptLink, true);
    navigation?.addEventListener('navigate', interceptNavigation);
    window.addEventListener('popstate', interceptPopState, true);
    return () => {
      document.removeEventListener('click', interceptLink, true);
      navigation?.removeEventListener('navigate', interceptNavigation);
      window.removeEventListener('popstate', interceptPopState, true);
      allowedDestination.current = null;
    };
  }, [isBlocked]);

  const promptLeaveTo = useCallback((nextUrl: string) => {
    pendingNavigation.current = { url: new URL(nextUrl, window.location.origin).href };
    setPendingDestination(nextUrl);
    setConfirmNavigation(true);
  }, []);

  const stay = useCallback(() => {
    pendingNavigation.current = null;
    setConfirmNavigation(false);
  }, []);

  const discardAndNavigate = useCallback(
    (onResetDraft: () => void) => {
      const pending = pendingNavigation.current;
      pendingNavigation.current = null;
      setConfirmNavigation(false);
      onResetDraft();
      const target = pending?.url ?? new URL(pendingDestination, window.location.href).href;
      allowedDestination.current = target;
      const navigation = (window as Window & { navigation?: { traverseTo?: (key: string) => Promise<unknown> } }).navigation;
      if (pending?.traversalKey && navigation?.traverseTo) {
        void navigation.traverseTo(pending.traversalKey).catch(() => {
          allowedDestination.current = null;
        });
      } else {
        router.push(pendingDestination);
      }
    },
    [pendingDestination, router],
  );

  return {
    confirmNavigation,
    dialogRef,
    promptLeaveTo,
    stay,
    discardAndNavigate,
  };
}
