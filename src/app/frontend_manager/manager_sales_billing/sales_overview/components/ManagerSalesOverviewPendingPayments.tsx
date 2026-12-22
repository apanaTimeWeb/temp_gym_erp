// RESPONSIBILITY: Renders ManagerSalesOverviewPendingPayments's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { MANAGER_SALES_OVERVIEW_API } from '@/app/frontend_manager/manager_sales_billing/sales_overview/config/manager_sales_overview.url_config';
import { useTranslations, useLocale } from 'next-intl';

import ManagerPagination from '@/components/ui/manager_pagination/ManagerPagination';
import { WhatsAppFormatter } from '@/lib/whatsapp_formatter';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_sales_billing/sales_overview/constants/ManagerSalesOverviewLocalEnvConfig';
import { MANAGER_ITEMS_PER_PAGE } from '@/app/frontend_manager/manager_sales_billing/sales_overview/constants/ManagerSalesOverviewLocalPaginationDefaults';
import { GYM_DETAILS } from '@/app/frontend_manager/manager_sales_billing/sales_overview/utils/ManagerSalesOverviewLocalGymIdentity';



import ManagerSalesOverviewEmptyState from '@/app/frontend_manager/manager_sales_billing/sales_overview/components/ManagerSalesOverviewEmptyState';
import { useManagerSalesOverviewLogic } from '@/app/frontend_manager/manager_sales_billing/sales_overview/hooks/useManagerSalesOverviewLogic';
import { ManagerSalesOverviewFormatCurrency, ManagerSalesOverviewFormatDate } from '@/app/frontend_manager/manager_sales_billing/sales_overview/utils/ManagerSalesOverviewFormatters';
import type { PendingPaymentMember } from '@/app/frontend_manager/manager_sales_billing/sales_overview/types/manager_sales_overview.types';


const PENDING_SKELETON_KEYS = ['p-skel-a', 'p-skel-b', 'p-skel-c', 'p-skel-d', 'p-skel-e'] as const;

/** @description Renders the ManagerSalesOverviewPendingPayments component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (11 documented module/import dependencies).. @edge-case Preserves empty state, error state. */
export default function ManagerSalesOverviewPendingPayments() {
  const t = useTranslations('MANAGER_SALES_OVERVIEW');
  const locale = useLocale();

  const { currentPage, setCurrentPage, pendingPayments, pendingTotal, isPending, isError, errorMessage, showToast } = useManagerSalesOverviewLogic();

  const totalPages = Math.ceil(pendingPayments.length / MANAGER_ITEMS_PER_PAGE) || 1;
  const visiblePendingPayments = pendingPayments.slice((currentPage - 1) * MANAGER_ITEMS_PER_PAGE, currentPage * MANAGER_ITEMS_PER_PAGE);

  if (isPending) {
    return (
      <div role="status" aria-busy="true" aria-label={t('TAB_PENDING_PAYMENTS')} className="space-y-3">
        {PENDING_SKELETON_KEYS.map((key) => (
          <div key={key} className="motion-safe:animate-pulse flex items-center justify-between p-4 border border-border rounded-xl bg-card">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-input rounded-full"></div>
              <div>
                <div className="h-4 bg-input rounded w-24 mb-1"></div>
                <div className="h-3 bg-input rounded w-16"></div>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-end">
                <div className="h-4 bg-input rounded w-16 mb-1 ms-auto"></div>
                <div className="h-3 bg-input rounded w-20"></div>
              </div>
              <div className="w-24 h-8 bg-input rounded-lg"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div role="alert" className="text-center py-16 bg-card rounded-2xl border border-danger">
        <p className="text-danger-text font-medium">{errorMessage || t("TEXT_GENERIC_ERROR")}</p>
        <span className="text-sm text-text-secondary">{t("COPY_RETRY_REQUEST_2")}</span>
      </div>
    );
  }

  return (
    <div>
      <p className="text-sm text-text-secondary mb-4">
        {pendingPayments.length} {t("COPY_MEMBERS_PENDING_PAYMENTS")} · {t("COPY_TOTAL")}: {ManagerSalesOverviewFormatCurrency(pendingTotal, ManagerEnvConfig.currencyCode, locale)}</p>
      <div className="space-y-3">
        {visiblePendingPayments.map((p: PendingPaymentMember, mapIndex) => (
          <div key={p.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border border-border rounded-xl hover:border-warning motion-safe:transition-shadow motion-safe:hover:-translate-y-1 hover:shadow-card bg-card">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 bg-danger rounded-full flex items-center justify-center text-on-danger font-semibold text-sm shrink-0" data-testid="manager_sales-managersalespendingpayments-status-badge-1">
                {p.name.charAt(0)}
              </div>
              <div className="min-w-0">
                <p className="font-medium text-text-primary truncate">{p.name}</p>
                <p className="text-xs text-text-secondary truncate">{p.plan || t('COPY_STANDARD')} · {t("COPY_PLAN")}</p>
              </div>
            </div>
            <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
              <div className="text-end">
                <p className="font-bold text-danger-text">{ManagerSalesOverviewFormatCurrency(p.pendingAmount || 0, ManagerEnvConfig.currencyCode, locale)}</p>
                <p className="text-xs text-text-secondary">{t('COPY_DAYS_OVERDUE_COUNT', { count: p.daysOverdue || 0 })}</p>
              </div>
              <button
                className="min-h-11 px-3 py-1.5 text-xs text-on-primary bg-primary rounded-lg font-medium motion-safe:transition-colors hover:bg-primary-hover motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
                data-testid={`manager_sales-sales-managersalespendingpayments-button-days-overdue-${mapIndex}`}
                onClick={() => {
                  const waText = WhatsAppFormatter.formatReceipt({
                    title: GYM_DETAILS.name,
                    subtitle: t("COPY_PAYMENT_REMINDER"),
                    date: ManagerSalesOverviewFormatDate(new Date().toISOString(), locale),
                    customerInfo: {
                      [t('COPY_MEMBER_LABEL')]: p.name,
                      [t('COPY_PLAN')]: p.plan || t('COPY_STANDARD') },
                    sections: [
                      {
                        title: t("COPY_OUTSTANDING_DUES"),
                        items: {
                          [t('COPY_TOTAL')]: ManagerSalesOverviewFormatCurrency(p.pendingAmount || 0, ManagerEnvConfig.currencyCode, locale),
                          [t('COPY_DAYS_OVERDUE_LABEL')]: `${p.daysOverdue || 0}` }
                      }
                    ],
                    footer: t('COPY_PAYMENT_REMINDER_FOOTER')
                  });
                  const rawPhone = p.phone?.replace(/\D/g, '') || '';
                  if (!rawPhone) {
                    showToast(t('COPY_NO_PHONE_FOR_REMINDER'), 'warning');
                    return;
                  }
                  const cleanPhone = rawPhone.startsWith('91') && rawPhone.length === 12
                    ? rawPhone
                    : rawPhone.length === 10
                    ? `91${rawPhone}`
                    : rawPhone;
                  const target = cleanPhone ? `/${cleanPhone}` : '';
                  const popup = window.open(`${MANAGER_SALES_OVERVIEW_API.INTEGRATIONS.WHATSAPP_WEB_BASE}${target}?text=${encodeURIComponent(waText)}`, '_blank', 'noopener,noreferrer');
                  if (popup) popup.opener = null;
                }}
                
               type="button">{t("COPY_SEND_REMINDER")}</button>
            </div>
          </div>
        ))}
        {pendingPayments.length === 0 && (
          <ManagerSalesOverviewEmptyState message={t("COPY_NO_PENDING_PAYMENTS")} subtext={t("COPY_ALL_MEMBERS_UP_DATE")} />
        )}
      </div>
      <div className="mt-4 pt-4 border-t border-border">
          <ManagerPagination data-testid="manager_sales-managersalespendingpayments-managerpagination-1"
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </div>
    </div>
  );
}
