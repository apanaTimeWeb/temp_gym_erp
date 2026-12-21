"use client";
// RESPONSIBILITY: Protects dirty Hr forms from accidental navigation.
// DATA FLOW: Form isDirty → feature-local guard → approved shell confirmation infrastructure → navigation continuation.

import { useCallback, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useAdminNavigationLayoutConfirm } from '@/app/frontend_admin/admin_hr/hr_staff_management/hooks/useAdminHrStaffManagementConfirm';

/** @description Prevents accidental browser exits and same-origin navigation while a Hr form is dirty. @dependencies Uses the feature dirty-state signal plus approved shell confirmation infrastructure. @edge-case Preserves beforeunload protection, anchor interception, and explicit discard confirmation. @param isDirty - Input consumed by this hook as declared by its TypeScript signature. @returns The hook’s typed data, state, actions, and recovery handlers. */
export function useAdminHrUnsavedChangesGuard(isDirty: boolean) {
  const router = useRouter();
  const pathname = usePathname();
  const { confirm } = useAdminNavigationLayoutConfirm();
  const t = useTranslations('admin_layout');
  const confirmDiscardIfDirty = useCallback(async () => {
    if (!isDirty) return true;
    return confirm({ title: t('AdminUnsavedChangesGuard.title'), message: t('AdminUnsavedChangesGuard.message'), confirmText: t('AdminUnsavedChangesGuard.discard'), type: 'warning' });
  }, [confirm, isDirty, t]);
  const handleNavigationAttempt = useCallback(async (event: MouseEvent) => {
    if (!isDirty || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const anchor = target.closest('a[href]');
    if (!(anchor instanceof HTMLAnchorElement)) return;
    // A new browsing context or download does not replace the dirty current tab.
    if (anchor.hasAttribute('download') || (anchor.target && anchor.target.toLowerCase() !== '_self')) return;
    const url = new URL(anchor.href, window.location.href);
    if (url.origin !== window.location.origin || (url.pathname === pathname && url.search === window.location.search)) return;
    event.preventDefault();
    const shouldLeave = await confirm({ title: t('AdminUnsavedChangesGuard.title'), message: t('AdminUnsavedChangesGuard.message'), confirmText: t('AdminUnsavedChangesGuard.leave'), type: 'warning' });
    if (shouldLeave) router.push(`${url.pathname}${url.search}${url.hash}`);
  }, [confirm, isDirty, pathname, router, t]);
  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!isDirty) return;
      event.preventDefault();
      event.returnValue = t('AdminUnsavedChangesGuard.message');
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('click', handleNavigationAttempt, true);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('click', handleNavigationAttempt, true);
    };
  }, [handleNavigationAttempt, isDirty, t]);
  return { confirmDiscardIfDirty };
}
