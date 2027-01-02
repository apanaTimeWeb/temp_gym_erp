// RESPONSIBILITY: Renders sortable sticky table header for finance_payments table (keeps PaymentsTable within line ceiling).
// DATA FLOW: sort state + handlers -> AdminFinancePaymentsTableHeader -> accessible sticky <thead>.
'use client';

import { ChevronDown, ChevronsUpDown, ChevronUp } from 'lucide-react';
import { useTranslations } from 'next-intl';

import {
  FINANCE_PAYMENT_TABLE_HEADER_LABEL_KEYS,
  PAYMENTS_TABLE_HEADERS,
} from '@/app/frontend_admin/admin_finance/finance_payments/constants/AdminFinancePaymentsConstants';
import type { AdminFinanceSortDirection } from '@/app/frontend_admin/admin_finance/finance_payments/types/AdminFinancePaymentsSortTypes';
import type { AdminFinancePaymentSortKey } from '@/app/frontend_admin/admin_finance/finance_payments/types/AdminFinancePaymentsUiTypes';

const PAYMENT_SORT_KEYS: AdminFinancePaymentSortKey[] = ['invoiceNo', 'member', 'amount', 'method', 'status', 'paidAt'];

interface AdminFinancePaymentsTableHeaderProps {
  readonly sortKey: AdminFinancePaymentSortKey;
  readonly sortDir: AdminFinanceSortDirection;
  readonly testIdPrefix: string;
  readonly onSort: (key: AdminFinancePaymentSortKey) => void;
}

export default function AdminFinancePaymentsTableHeader({
  sortKey,
  sortDir,
  testIdPrefix,
  onSort,
}: AdminFinancePaymentsTableHeaderProps) {
  const t = useTranslations();
  return (
    <thead className="sticky top-0 z-10 bg-floating text-secondary">
      <tr className="border-b border-border">
        {PAYMENTS_TABLE_HEADERS.map((header, index) => {
          const key = PAYMENT_SORT_KEYS[index];
          const label = t(FINANCE_PAYMENT_TABLE_HEADER_LABEL_KEYS[header]);
          return (
            <th
              key={header}
              scope="col"
              aria-sort={key ? (sortKey === key ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none') : undefined}
              className={`px-4 py-3 text-xs font-semibold uppercase tracking-wider whitespace-nowrap ${
                index === 0 ? 'sticky start-0 z-10 bg-floating border-e border-border text-start' : index === 2 ? 'text-end' : 'text-start'
              }`}
            >
              {label}
              {key && (
                <button
                  type="button"
                  onClick={() => onSort(key)}
                  className="min-h-11 min-w-11 ms-1 inline-flex align-middle items-center justify-center rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:active:scale-95"
                  aria-label={t('admin_finance_payments_table.auto_sortBy', { header: label })}
                  title={t('admin_finance_payments_table.auto_sortBy', { header: label })}
                  data-testid={`${testIdPrefix}-${index}-1`}
                >
                  {sortKey === key ? (
                    sortDir === 'asc' ? (
                      <ChevronUp size={18} className="text-text-primary" strokeWidth={2} aria-hidden="true" />
                    ) : (
                      <ChevronDown size={18} className="text-text-primary" strokeWidth={2} aria-hidden="true" />
                    )
                  ) : (
                    <ChevronsUpDown size={18} className="text-disabled" strokeWidth={2} aria-hidden="true" />
                  )}
                </button>
              )}
            </th>
          );
        })}
        <th scope="col" className="px-4 py-3 text-end text-xs font-semibold uppercase tracking-wider whitespace-nowrap">
          Actions
        </th>
      </tr>
    </thead>
  );
}
