// DATA FLOW: Composer dirty flag → unsaved-changes guard → browser beforeunload & in-app confirm dialog.
'use client';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect } from 'react';
import { useTranslations } from 'next-intl';

import { useConfirm } from '@/components/ui/manager_confirm_provider/ManagerConfirmProvider';

/**
 * @description Protects unsaved win-back composer edits from accidental browser exit, drawer dismissal, or in-app navigation (Rule 79).
 */
export function useManagerCommunicationsChurnRecoveryUnsavedGuard(isDirty: boolean) {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');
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

  const confirmAndClose = useCallback(async (onClose: () => void) => {
    const shouldClose = await askBeforeDiscard();
    if (shouldClose) onClose();
    return shouldClose;
  }, [askBeforeDiscard]);

  // EFFECT: Attach exit and same-origin link interception strictly while composer draft is dirty.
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
