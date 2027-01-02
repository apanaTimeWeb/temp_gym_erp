// RESPONSIBILITY: Accessible PCI-safe tokenized modal for registering CARD (last4/brand/expiry), UPI, or NETBANKING payment methods.
// DATA FLOW: Form submit (RHF+Zod) -> AdminSubscriptionsApi.addPaymentMethod -> TanStack Query invalidation -> toast.
'use client';

import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2, ShieldCheck, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';

import {
  AdminSubscriptionsApi,
  type AddPaymentMethodPayload,
} from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/api/admin_billing_subscription_payment_methods_api';
import { adminToast } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/components/feedback/AdminBillingSubscriptionPaymentMethodsToastService';
import { ADMIN_SUBSCRIPTIONS_QUERY_KEYS } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/constants/AdminBillingSubscriptionPaymentMethodsQueryKeys';
import { extractSafePaymentMethodErrorMessage } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/utils/AdminBillingSubscriptionPaymentMethodsSafeError';
import { usePermissions } from '@/lib/usePermissions';

const addMethodSchema = z
  .object({
    methodType: z.enum(['CARD', 'UPI', 'NETBANKING']),
    brand: z.string().max(40).optional(),
    last4: z.string().optional(),
    expiryMonth: z.string().optional(),
    expiryYear: z.string().optional(),
    upiId: z.string().max(120).optional(),
    bankName: z.string().max(120).optional(),
    isDefault: z.boolean(),
  })
  .superRefine((vals, ctx) => {
    if (vals.methodType === 'CARD') {
      if (!vals.brand?.trim()) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['brand'], message: 'brandRequired' });
      }
      if (!/^\d{4}$/.test(vals.last4?.trim() ?? '')) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['last4'], message: 'last4Invalid' });
      }
      if (vals.expiryMonth?.trim()) {
        const m = Number(vals.expiryMonth);
        if (!Number.isInteger(m) || m < 1 || m > 12) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['expiryMonth'], message: 'expiryMonthInvalid' });
        }
      }
      if (vals.expiryYear?.trim()) {
        const y = Number(vals.expiryYear);
        if (!Number.isInteger(y) || y < 2025 || y > 2060) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['expiryYear'], message: 'expiryYearInvalid' });
        }
      }
    } else if (vals.methodType === 'UPI') {
      if (!/^[a-zA-Z0-9.\-_]{2,64}@[a-zA-Z0-9]{2,32}$/.test(vals.upiId?.trim() ?? '')) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['upiId'], message: 'upiInvalid' });
      }
    } else if ((vals.bankName?.trim().length ?? 0) < 2) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['bankName'], message: 'bankRequired' });
    }
  });

type AddMethodFormValues = z.infer<typeof addMethodSchema>;

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export default function AdminBillingSubscriptionPaymentMethodsAddModal({ isOpen, onClose }: Props) {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const [rootError, setRootError] = useState('');

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<AddMethodFormValues>({
    resolver: zodResolver(addMethodSchema),
    defaultValues: {
      methodType: 'CARD',
      brand: 'VISA',
      last4: '',
      expiryMonth: '',
      expiryYear: '',
      upiId: '',
      bankName: '',
      isDefault: false,
    },
  });

  const methodType = useWatch({ control, name: 'methodType' });

  const mutation = useMutation({
    mutationFn: (payload: AddPaymentMethodPayload) =>
      AdminSubscriptionsApi.addPaymentMethod(payload, crypto.randomUUID()),
    onSuccess: (res) => {
      adminToast.success(res.message, 'admin-pm-add-success');
      void queryClient.invalidateQueries({
        queryKey: ADMIN_SUBSCRIPTIONS_QUERY_KEYS.scopedKey(
          { tenantId: user?.tenantId ?? null, userId: user?.id ?? null },
          'payment-methods',
        ),
      });
      reset();
      setRootError('');
      onClose();
    },
    onError: (err) => {
      setRootError(
        extractSafePaymentMethodErrorMessage(err, t('admin_billing_subscription_payment_methods.requestFailed')),
      );
    },
  });

  if (!isOpen) return null;

  const translateErr = (code?: string) =>
    code ? t(`admin_billing_subscription_payment_methods.addModal.validation.${code}`) : '';

  const onSubmit = (vals: AddMethodFormValues) => {
    setRootError('');
    const payload: AddPaymentMethodPayload = {
      methodType: vals.methodType,
      isDefault: vals.isDefault,
      ...(vals.methodType === 'CARD'
        ? {
            brand: vals.brand?.trim().toUpperCase(),
            last4: vals.last4?.trim(),
            ...(vals.expiryMonth?.trim() ? { expiryMonth: Number(vals.expiryMonth) } : {}),
            ...(vals.expiryYear?.trim() ? { expiryYear: Number(vals.expiryYear) } : {}),
          }
        : {}),
      ...(vals.methodType === 'UPI' ? { upiId: vals.upiId?.trim() } : {}),
      ...(vals.methodType === 'NETBANKING' ? { bankName: vals.bankName?.trim() } : {}),
    };
    mutation.mutate(payload);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-pm-add-modal-title"
      data-testid="admin_subscriptions-add-payment-method-modal"
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop p-4"
    >
      <div className="flex max-h-dialog-desktop w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-border bg-floating shadow-dialog">
        <div className="flex shrink-0 items-center justify-between border-b border-border bg-floating px-6 py-4">
          <h3 id="admin-pm-add-modal-title" className="text-lg font-bold text-text-primary">
            {t('admin_billing_subscription_payment_methods.addModal.title')}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('admin_billing_subscription_payment_methods.addModal.cancel')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="min-h-0 flex-1 space-y-4 overflow-y-auto p-6">
          <div className="flex items-start gap-2.5 rounded-xl border border-info bg-info-bg p-3 text-xs text-info-text">
            <ShieldCheck size={18} strokeWidth={2} className="shrink-0 mt-0.5" aria-hidden="true" />
            <span>{t('admin_billing_subscription_payment_methods.addModal.pciNotice')}</span>
          </div>

          {rootError && (
            <div role="alert" data-testid="admin_subscriptions-add-pm-error" className="rounded-xl border border-danger bg-danger-bg px-3.5 py-2.5 text-xs text-danger-text">
              {rootError}
            </div>
          )}

          <div>
            <label htmlFor="admin-pm-method-type" className="mb-1.5 block text-sm font-medium text-text-primary">
              {t('admin_billing_subscription_payment_methods.addModal.methodType')}
            </label>
            <select
              id="admin-pm-method-type"
              data-testid="admin_subscriptions-add-pm-type"
              {...register('methodType')}
              className="min-h-11 w-full rounded-xl border border-border-input bg-input px-3.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <option value="CARD">{t('admin_billing_subscription_payment_methods.addModal.typeCard')}</option>
              <option value="UPI">{t('admin_billing_subscription_payment_methods.addModal.typeUpi')}</option>
              <option value="NETBANKING">{t('admin_billing_subscription_payment_methods.addModal.typeNetbanking')}</option>
            </select>
          </div>

          {methodType === 'CARD' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="admin-pm-brand" className="mb-1.5 block text-sm font-medium text-text-primary">
                  {t('admin_billing_subscription_payment_methods.addModal.brand')}
                </label>
                <select
                  id="admin-pm-brand"
                  data-testid="admin_subscriptions-add-pm-brand"
                  {...register('brand')}
                  className="min-h-11 w-full rounded-xl border border-border-input bg-input px-3.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <option value="VISA">VISA</option>
                  <option value="MASTERCARD">MASTERCARD</option>
                  <option value="RUPAY">RUPAY</option>
                  <option value="AMEX">AMEX</option>
                </select>
                {errors.brand && <p role="alert" className="mt-1 text-xs text-danger-text">{translateErr(errors.brand.message)}</p>}
              </div>

              <div>
                <label htmlFor="admin-pm-last4" className="mb-1.5 block text-sm font-medium text-text-primary">
                  {t('admin_billing_subscription_payment_methods.addModal.last4')}
                </label>
                <input
                  id="admin-pm-last4"
                  data-testid="admin_subscriptions-add-pm-last4"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="4242"
                  {...register('last4')}
                  aria-invalid={Boolean(errors.last4)}
                  className="min-h-11 w-full rounded-xl border border-border-input bg-input px-3.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                />
                {errors.last4 && <p role="alert" className="mt-1 text-xs text-danger-text">{translateErr(errors.last4.message)}</p>}
              </div>

              <div>
                <label htmlFor="admin-pm-exp-month" className="mb-1.5 block text-sm font-medium text-text-primary">
                  {t('admin_billing_subscription_payment_methods.addModal.expiryMonth')}
                </label>
                <input
                  id="admin-pm-exp-month"
                  data-testid="admin_subscriptions-add-pm-exp-month"
                  type="text"
                  inputMode="numeric"
                  maxLength={2}
                  placeholder="08"
                  {...register('expiryMonth')}
                  className="min-h-11 w-full rounded-xl border border-border-input bg-input px-3.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                />
                {errors.expiryMonth && <p role="alert" className="mt-1 text-xs text-danger-text">{translateErr(errors.expiryMonth.message)}</p>}
              </div>

              <div>
                <label htmlFor="admin-pm-exp-year" className="mb-1.5 block text-sm font-medium text-text-primary">
                  {t('admin_billing_subscription_payment_methods.addModal.expiryYear')}
                </label>
                <input
                  id="admin-pm-exp-year"
                  data-testid="admin_subscriptions-add-pm-exp-year"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="2030"
                  {...register('expiryYear')}
                  className="min-h-11 w-full rounded-xl border border-border-input bg-input px-3.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                />
                {errors.expiryYear && <p role="alert" className="mt-1 text-xs text-danger-text">{translateErr(errors.expiryYear.message)}</p>}
              </div>
            </div>
          )}

          {methodType === 'UPI' && (
            <div>
              <label htmlFor="admin-pm-upi" className="mb-1.5 block text-sm font-medium text-text-primary">
                {t('admin_billing_subscription_payment_methods.addModal.upiId')}
              </label>
              <input
                id="admin-pm-upi"
                data-testid="admin_subscriptions-add-pm-upi"
                type="text"
                maxLength={120}
                placeholder="gymowner@okaxis"
                {...register('upiId')}
                aria-invalid={Boolean(errors.upiId)}
                className="min-h-11 w-full rounded-xl border border-border-input bg-input px-3.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
              {errors.upiId && <p role="alert" className="mt-1 text-xs text-danger-text">{translateErr(errors.upiId.message)}</p>}
            </div>
          )}

          {methodType === 'NETBANKING' && (
            <div>
              <label htmlFor="admin-pm-bank" className="mb-1.5 block text-sm font-medium text-text-primary">
                {t('admin_billing_subscription_payment_methods.addModal.bankName')}
              </label>
              <input
                id="admin-pm-bank"
                data-testid="admin_subscriptions-add-pm-bank"
                type="text"
                maxLength={120}
                placeholder="HDFC Bank"
                {...register('bankName')}
                aria-invalid={Boolean(errors.bankName)}
                className="min-h-11 w-full rounded-xl border border-border-input bg-input px-3.5 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
              {errors.bankName && <p role="alert" className="mt-1 text-xs text-danger-text">{translateErr(errors.bankName.message)}</p>}
            </div>
          )}

          <label className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-input px-3.5 py-2 text-sm text-text-primary">
            <input
              type="checkbox"
              data-testid="admin_subscriptions-add-pm-default"
              {...register('isDefault')}
              className="h-4 w-4 rounded border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
            {t('admin_billing_subscription_payment_methods.addModal.setDefault')}
          </label>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 rounded-xl border border-border px-4 text-sm font-semibold text-text-secondary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              {t('admin_billing_subscription_payment_methods.addModal.cancel')}
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              data-testid="admin_subscriptions-add-pm-submit"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              {mutation.isPending && <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />}
              {t('admin_billing_subscription_payment_methods.addModal.submit')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
