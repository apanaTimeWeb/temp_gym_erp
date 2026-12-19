'use client';
// RESPONSIBILITY: Execute Superadmin affiliate mutations, double confirmations, idempotency lifecycle, and form error mapping.
// DATA FLOW: SuperadminAffiliatesManagementMain → useSuperadminAffiliatesManagementMutations → affiliatesApi.

import { useCallback, useRef } from 'react';

import { useTranslations } from 'next-intl';
import type { UseFormReturn } from 'react-hook-form';

import { useConfirm } from '@/components/ui/Feedback/ConfirmProvider';

import { affiliatesApi } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/api/superadmin_affiliates_management.api';
import {
  SUPERADMIN_AFFILIATE_MODAL_FIELDS,
  SUPERADMIN_AFFILIATE_STATUS_CODES,
} from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/constants/superadmin_affiliates_management.constants';
import { useSuperadminAffiliatesManagementMutation } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/hooks/useSuperadminAffiliatesManagementMutation';
import { applySuperadminAffiliatesManagementFormApiErrors } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/utils/SuperadminAffiliatesManagementFormApiErrors';
import { createSuperadminAffiliatesIdempotencyKey } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/utils/SuperadminAffiliatesManagementIdempotency';

import type { Affiliate, AffiliateFormData, AffiliateStatus } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/types/superadmin_affiliates_management.types';

/** Owns affiliate CRUD, status toggle, and commission payout mutations with intent-scoped UUIDv4 idempotency. */
export function useSuperadminAffiliatesManagementMutations(
  setIsModalOpen: (open: boolean) => void,
  setEditingAffiliate: (affiliate: Affiliate | null) => void,
  form: UseFormReturn<AffiliateFormData>,
  editingAffiliate: Affiliate | null,
) {
  const t = useTranslations('superadmin_affiliates');
  const { mutate, isMutating } = useSuperadminAffiliatesManagementMutation();
  const { confirm } = useConfirm();
  const idempotencyKeysRef = useRef(new Map<string, { fingerprint: string; key: string }>());

  const getKey = useCallback((scope: string, intent: unknown): string => {
    const fingerprint = JSON.stringify(intent);
    const previous = idempotencyKeysRef.current.get(scope);
    if (previous?.fingerprint === fingerprint) return previous.key;
    const key = createSuperadminAffiliatesIdempotencyKey();
    idempotencyKeysRef.current.set(scope, { fingerprint, key });
    return key;
  }, []);

  const clearKey = useCallback((scope: string): void => {
    idempotencyKeysRef.current.delete(scope);
  }, []);

  const handleAddAffiliate = useCallback(async (data: AffiliateFormData) => {
    if (isMutating) return null;
    const createKey = getKey('create', data);
    return mutate<Affiliate>(() => affiliatesApi.createAffiliate(data, createKey), {
      toastId: 'superadmin-affiliate-create',
      onError: (err) => { applySuperadminAffiliatesManagementFormApiErrors(err, form.setError, [...SUPERADMIN_AFFILIATE_MODAL_FIELDS], t('ui.action_failed_retry')); },
      onSuccess: () => { clearKey('create'); setIsModalOpen(false); form.reset(); },
    });
  }, [clearKey, form, getKey, isMutating, mutate, setIsModalOpen, t]);

  const handleEditAffiliate = useCallback(async (data: AffiliateFormData) => {
    if (!editingAffiliate || isMutating) return null;
    const scope = `update:${editingAffiliate.id}`;
    const updateKey = getKey(scope, data);
    return mutate<Affiliate>(() => affiliatesApi.updateAffiliate(editingAffiliate.id, data, updateKey), {
      toastId: `superadmin-affiliate-update-${editingAffiliate.id}`,
      onError: (err) => { applySuperadminAffiliatesManagementFormApiErrors(err, form.setError, [...SUPERADMIN_AFFILIATE_MODAL_FIELDS], t('ui.action_failed_retry')); },
      onSuccess: () => { clearKey(scope); setIsModalOpen(false); setEditingAffiliate(null); form.reset(); },
    });
  }, [clearKey, editingAffiliate, form, getKey, isMutating, mutate, setEditingAffiliate, setIsModalOpen, t]);

  const handleToggleAffiliateStatus = useCallback(async (id: string, currentStatus: AffiliateStatus) => {
    if (isMutating) return null;
    const isActive = currentStatus === SUPERADMIN_AFFILIATE_STATUS_CODES.ACTIVE;
    let confirmed = false;
    try {
      confirmed = await confirm({
        title: isActive ? t('ui.confirm_suspend_affiliate_title') : t('ui.confirm_activate_affiliate_title'),
        message: isActive ? t('ui.suspend_affiliate_mutation_message') : t('ui.activate_affiliate_mutation_message'),
        type: isActive ? 'danger' : 'info',
        confirmText: isActive ? t('ui.suspend_affiliate_action') : t('ui.activate_affiliate_action'),
        cancelText: t('ui.cancel_action'),
      });
    } catch {
      return null;
    }
    if (!confirmed) return null;
    const newStatus: AffiliateStatus = isActive ? SUPERADMIN_AFFILIATE_STATUS_CODES.INACTIVE : SUPERADMIN_AFFILIATE_STATUS_CODES.ACTIVE;
    const scope = `status:${id}`;
    const statusKey = getKey(scope, { id, newStatus });
    return mutate<Affiliate>(() => affiliatesApi.updateAffiliateStatus(id, newStatus, statusKey), {
      toastId: `superadmin-affiliate-status-${id}`,
      onSuccess: () => clearKey(scope),
    });
  }, [clearKey, confirm, getKey, isMutating, mutate, t]);

  const handleDeleteAffiliate = useCallback(async (id: string) => {
    if (isMutating) return null;
    let confirmed = false;
    try {
      confirmed = await confirm({
        title: t('ui.confirm_delete_affiliate_title'),
        message: t('ui.delete_affiliate_short_message'),
        type: 'danger',
        confirmText: t('ui.delete_action'),
        cancelText: t('ui.cancel_action'),
      });
    } catch {
      return null;
    }
    if (!confirmed) return null;
    const scope = `delete:${id}`;
    const deleteKey = getKey(scope, { id, action: 'delete' });
    return mutate<void>(() => affiliatesApi.deleteAffiliate(id, deleteKey), {
      toastId: `superadmin-affiliate-delete-${id}`,
      onSuccess: () => clearKey(scope),
    });
  }, [clearKey, confirm, getKey, isMutating, mutate, t]);

  const handlePayCommission = useCallback(async (affiliate: Affiliate) => {
    if (isMutating) return null;
    const scope = `pay:${affiliate.id}`;
    const payKey = getKey(scope, { id: affiliate.id, amount: affiliate.pendingPayout, currency: affiliate.currency, action: 'pay' });
    return mutate<Affiliate>(() => affiliatesApi.payAffiliateCommission(affiliate.id, payKey), {
      toastId: `superadmin-affiliate-pay-${affiliate.id}`,
      onSuccess: () => clearKey(scope),
    });
  }, [clearKey, getKey, isMutating, mutate]);

  return { isMutating, handleAddAffiliate, handleEditAffiliate, handleToggleAffiliateStatus, handleDeleteAffiliate, handlePayCommission };
}
