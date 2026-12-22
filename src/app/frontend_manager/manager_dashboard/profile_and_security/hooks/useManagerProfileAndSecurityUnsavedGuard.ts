// DATA FLOW: Form dirty state → unsaved-changes guard → browser beforeunload, same-origin link interception, and tab-switch confirm.
'use client';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect } from 'react';
import { useTranslations } from 'next-intl';

import { useConfirm } from '@/components/ui/manager_confirm_provider/ManagerConfirmProvider';

export function useManagerProfileAndSecurityUnsavedGuard(isDirty: boolean) {
  const t = useTranslations('MANAGER_PROFILE_AND_SECURITY');
  const router = useRouter();
  const { confirm } = useConfirm();

  const askBeforeDiscard = useCallback(async () => {
    if (!isDirty) return true;
    return confirm({
      title: t('UNSAVED_CHANGES_TITLE'),
      message: t('UNSAVED_CHANGES_MESSAGE'),
      confirmText: t('DISCARD_CHANGES'),
      cancelText: t('KEEP_EDITING'),
      type: 'warning',
    });
  }, [confirm, isDirty, t]);

  const confirmAndClose = useCallback(
    async (action: () => void) => {
      if (await askBeforeDiscard()) action();
    },
    [askBeforeDiscard],
  );

  // EFFECT: Register exit and same-origin link interception strictly while either form draft is dirty.
  useEffect(() => {
    if (!isDirty) return undefined;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };

    const handleDocumentClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!(anchor instanceof HTMLAnchorElement) || (anchor.target && anchor.target !== '_self') || anchor.hasAttribute('download')) return;
      const targetUrl = new URL(anchor.href, window.location.href);
      const currentUrl = new URL(window.location.href);
      if (targetUrl.origin !== currentUrl.origin || targetUrl.href === currentUrl.href) return;
      event.preventDefault();
      event.stopPropagation();
      void askBeforeDiscard().then((shouldLeave) => {
        if (shouldLeave) router.push(`${targetUrl.pathname}${targetUrl.search}${targetUrl.hash}`);
      });
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('click', handleDocumentClick, true);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('click', handleDocumentClick, true);
    };
  }, [askBeforeDiscard, isDirty, router]);

  return { askBeforeDiscard, confirmAndClose };
}
