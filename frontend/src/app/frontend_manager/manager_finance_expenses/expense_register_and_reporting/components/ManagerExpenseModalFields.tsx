// RESPONSIBILITY: Renders the form inputs and receipt attachment control inside ManagerExpenseRegisterAndReportingModal.
'use client';
import type { ChangeEvent } from 'react';

import { Upload } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Controller, type UseFormReturn } from 'react-hook-form';

import ManagerSearchableDropdown from '@/components/ui/manager_searchable_dropdown/ManagerSearchableDropdown';

import {
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_LABEL_KEYS,
  EXPENSE_STATUS_LABELS,
  MANAGER_EXPENSE_MAX_AMOUNT_MAJOR_UNITS,
} from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/constants/manager_expense_register_and_reporting_shared.constants';
import {
  EXPENSE_NOTES_MAX,
  EXPENSE_RECEIPT_URL_MAX,
  EXPENSE_REFERENCE_MAX,
  EXPENSE_TITLE_MAX,
  EXPENSE_VENDOR_MAX,
} from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/schemas/manager_expense_register_and_reporting_form.schemas';
import type { ExpenseFormValues } from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/types/manager_expense_register_and_reporting_form.types';

const EXPENSE_VALIDATION_KEYS = new Set(['VAL_TITLE_REQ', 'VAL_TITLE_MAX', 'VAL_CATEGORY_REQ', 'VAL_AMOUNT_MIN', 'VAL_AMOUNT_MAX', 'VAL_DATE_REQ', 'VAL_REFERENCE_MAX', 'VAL_NOTES_MAX', 'VAL_RECEIPT_URL_MAX', 'VAL_RECEIPT_URL_INVALID', 'VAL_VENDOR_MAX']);
const PAYMENT_MODE_ITEMS = [
  ['Cash', 'COPY_PAYMENT_MODE_CASH'],
  ['UPI', 'COPY_PAYMENT_MODE_UPI'],
  ['Card', 'COPY_PAYMENT_MODE_CARD'],
  ['NetBanking', 'COPY_PAYMENT_MODE_NETBANKING'],
  ['Cheque', 'COPY_PAYMENT_MODE_CHEQUE'],
  ['Bank Transfer', 'COPY_PAYMENT_MODE_BANK_TRANSFER'],
  ['Other', 'COPY_PAYMENT_MODE_OTHER'],
] as const;

const FIELD_BASE_CLASS =
  'w-full min-h-11 border rounded-xl px-4 py-2.5 text-sm bg-input text-text-primary motion-safe:transition-colors motion-safe:duration-base ease-in-out focus-visible:outline-none focus-visible:ring-2';

export interface ManagerExpenseModalFieldsProps {
  form: UseFormReturn<ExpenseFormValues>;
  receiptFileName: string | null;
  fileError: string | null;
  onReceiptFileUpload: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemoveReceiptFile: () => void;
}

/** @description Renders all validated RHF fields for creating or editing a branch expense. */
export function ManagerExpenseModalFields({ form, receiptFileName, fileError, onReceiptFileUpload, onRemoveReceiptFile }: ManagerExpenseModalFieldsProps) {
  const t = useTranslations('MANAGER_EXPENSE_REGISTER_AND_REPORTING');
  const { register, control, formState: { errors } } = form;
  const resolveMsg = (msg: string | undefined) => (msg && EXPENSE_VALIDATION_KEYS.has(msg) ? t(msg) : msg);
  const paymentModes = PAYMENT_MODE_ITEMS.map(([value, key]) => ({ value, label: t(key) }));

  return (
    <>
      {errors.root?.message && (
        <div role="alert" data-testid="manager_expenses-modal-root-error" className="rounded-xl border border-danger bg-danger-bg px-3 py-2 text-xs font-medium text-danger-text">
          {errors.root.message}
        </div>
      )}
      <div>
        <label htmlFor="manager-managerexpensesmodal-field-1" className="block text-sm font-medium text-text-secondary mb-1">
          {t('COPY_TITLE')}
        </label>
        <input
          id="manager-managerexpensesmodal-field-1"
          data-testid="manager_expenses-manager-expenses-modal-input-text-1"
          type="text"
          maxLength={EXPENSE_TITLE_MAX}
          placeholder={t('COPY_E_G_OCTOBER_ELECTRICITY_BILL')}
          {...register('title')}
          className={`${FIELD_BASE_CLASS} ${errors.title ? 'border-danger focus-visible:ring-danger' : 'border-border focus-visible:ring-focus-ring'}`}
          aria-invalid={errors.title ? 'true' : undefined}
          aria-describedby={errors.title ? 'managerexpensesmodal-title-error' : undefined}
        />
        {errors.title && (
          <p id="managerexpensesmodal-title-error" role="alert" className="text-danger-text text-xs mt-1">
            {resolveMsg(errors.title.message)}
          </p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-text-secondary mb-1">{t('COPY_CATEGORY')}</label>
        <Controller
          name="category"
          control={control}
          render={({ field }) => (
            <ManagerSearchableDropdown
              ariaLabel={t('COPY_CATEGORY')}
              ariaInvalid={Boolean(errors.category)}
              ariaDescribedBy={errors.category ? 'managerexpensesmodal-category-error' : undefined}
              dataTestId="manager_expenses-managerexpensesmodal-managersearchabledropdown-1"
              value={field.value || ''}
              onChange={field.onChange}
              options={EXPENSE_CATEGORIES.map((c) => ({ label: t(EXPENSE_CATEGORY_LABEL_KEYS[c] ?? 'COPY_CATEGORY_MISCELLANEOUS'), value: c }))}
              placeholder={t('COPY_SELECT_CATEGORY')}
            />
          )}
        />
        {errors.category && (
          <p id="managerexpensesmodal-category-error" role="alert" className="text-danger-text text-xs mt-1">
            {resolveMsg(errors.category.message)}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="manager-managerexpensesmodal-field-2" className="block text-sm font-medium text-text-secondary mb-1">
            {t('COPY_AMOUNT')}
          </label>
          <input
            id="manager-managerexpensesmodal-field-2"
            data-testid="manager_expenses-manager-expenses-modal-input-number"
            type="number"
            min="0"
            max={MANAGER_EXPENSE_MAX_AMOUNT_MAJOR_UNITS}
            step="0.01"
            placeholder={t('TEXT_AMOUNT_EXAMPLE')}
            {...register('amount', { valueAsNumber: true })}
            className={`${FIELD_BASE_CLASS} ${errors.amount ? 'border-danger focus-visible:ring-danger' : 'border-border focus-visible:ring-focus-ring'}`}
            aria-invalid={errors.amount ? 'true' : undefined}
            aria-describedby={errors.amount ? 'managerexpensesmodal-amount-error' : undefined}
          />
          {errors.amount && (
            <p id="managerexpensesmodal-amount-error" role="alert" className="text-danger-text text-xs mt-1">
              {resolveMsg(errors.amount.message)}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="manager-managerexpensesmodal-field-3" className="block text-sm font-medium text-text-secondary mb-1">
            {t('COPY_DATE')}
          </label>
          <input
            id="manager-managerexpensesmodal-field-3"
            data-testid="manager_expenses-manager-expenses-modal-input-date"
            type="date"
            {...register('date')}
            className={`${FIELD_BASE_CLASS} ${errors.date ? 'border-danger focus-visible:ring-danger' : 'border-border focus-visible:ring-focus-ring'}`}
            aria-invalid={errors.date ? 'true' : undefined}
            aria-describedby={errors.date ? 'managerexpensesmodal-date-error' : undefined}
          />
          {errors.date && (
            <p id="managerexpensesmodal-date-error" role="alert" className="text-danger-text text-xs mt-1">
              {resolveMsg(errors.date.message)}
            </p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="manager-managerexpensesmodal-field-4" className="block text-sm font-medium text-text-secondary mb-1">
          {t('COPY_STATUS')}
        </label>
        <select
          id="manager-managerexpensesmodal-field-4"
          data-testid="manager_expenses-manager-expenses-modal-select-option"
          {...register('status')}
          className={`${FIELD_BASE_CLASS} border-border focus-visible:ring-focus-ring`}
        >
          {Object.entries(EXPENSE_STATUS_LABELS).map(([val, label]) => (
            <option key={val} value={val} data-testid="manager_expenses-managerexpensesmodal-interactive">
              {val === 'PAID' ? t('COPY_STATUS_PAID') : val === 'PENDING' ? t('COPY_STATUS_PENDING') : label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="manager-managerexpensesmodal-field-5" className="block text-sm font-medium text-text-secondary mb-1">
          {t('COPY_REFERENCE_INVOICE_NO_OPTIONAL')}
        </label>
        <input
          id="manager-managerexpensesmodal-field-5"
          data-testid="manager_expenses-manager-expenses-modal-input-text-2"
          type="text"
          maxLength={EXPENSE_REFERENCE_MAX}
          placeholder={t('COPY_E_G_INV_2023_001')}
          {...register('referenceNo')}
          className={`${FIELD_BASE_CLASS} border-border focus-visible:ring-focus-ring`}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="manager-expense-vendor-name" className="block text-sm font-medium text-text-secondary mb-1">
            {t('COPY_VENDOR_LABEL')}
          </label>
          <input
            id="manager-expense-vendor-name"
            data-testid="manager_expenses-vendor-name-input"
            type="text"
            maxLength={EXPENSE_VENDOR_MAX}
            placeholder={t('COPY_VENDOR_PLACEHOLDER')}
            {...register('vendorName')}
            className={`${FIELD_BASE_CLASS} border-border focus-visible:ring-focus-ring`}
          />
        </div>
        <div>
          <label htmlFor="manager-expense-payment-mode" className="block text-sm font-medium text-text-secondary mb-1">
            {t('COPY_PAYMENT_MODE')}
          </label>
          <select
            id="manager-expense-payment-mode"
            data-testid="manager_expenses-payment-mode-select"
            {...register('paymentMode')}
            className={`${FIELD_BASE_CLASS} border-border focus-visible:ring-focus-ring`}
          >
            {paymentModes.map((mode) => (
              <option key={mode.value} value={mode.value}>
                {mode.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between gap-2 mb-1">
          <label htmlFor="manager-managerexpensesmodal-field-6" className="block text-sm font-medium text-text-secondary">
            {t('COPY_RECEIPT_URL_OPTIONAL')}
          </label>
          <label
            htmlFor="manager-expense-receipt-file"
            className="min-h-11 inline-flex items-center gap-1 text-xs font-semibold text-primary-text hover:underline cursor-pointer px-1"
          >
            <Upload size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('COPY_UPLOAD_RECEIPT')}</span>
          </label>
          <input
            id="manager-expense-receipt-file"
            data-testid="manager_expenses-receipt-file-input"
            type="file"
            accept="image/png,image/jpeg,image/webp,application/pdf"
            className="hidden"
            onChange={onReceiptFileUpload}
          />
        </div>
        <input
          id="manager-managerexpensesmodal-field-6"
          data-testid="manager_expenses-manager-expenses-modal-input-value"
          type="url"
          maxLength={EXPENSE_RECEIPT_URL_MAX}
          placeholder={t('COPY_HTTPS_EXAMPLE_COM_RECEIPT_JPG')}
          {...register('receiptUrl')}
          className={`${FIELD_BASE_CLASS} ${errors.receiptUrl ? 'border-danger focus-visible:ring-danger' : 'border-border focus-visible:ring-focus-ring'}`}
          aria-invalid={errors.receiptUrl ? 'true' : undefined}
          aria-describedby={errors.receiptUrl ? 'managerexpensesmodal-receiptUrl-error' : undefined}
        />
        {receiptFileName && (
          <div className="mt-2 flex items-center justify-between px-3 py-1.5 bg-card border border-border rounded-lg text-xs text-text-secondary">
            <span className="truncate max-w-xs">{receiptFileName}</span>
            <button
              type="button"
              onClick={onRemoveReceiptFile}
              className="min-h-11 min-w-11 px-2 text-danger-text hover:underline ms-2 font-medium"
            >
              {t('COPY_REMOVE_RECEIPT')}
            </button>
          </div>
        )}
        {fileError && (
          <p role="alert" className="text-danger-text text-xs mt-1">
            {fileError}
          </p>
        )}
        {errors.receiptUrl && (
          <p id="managerexpensesmodal-receiptUrl-error" role="alert" className="text-danger-text text-xs mt-1">
            {resolveMsg(errors.receiptUrl.message)}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="manager-managerexpensesmodal-field-7" className="block text-sm font-medium text-text-secondary mb-1">
          {t('COPY_NOTES_OPTIONAL')}
        </label>
        <textarea
          id="manager-managerexpensesmodal-field-7"
          data-testid="manager_expenses-manager-expenses-modal-textarea-message-input"
          rows={3}
          maxLength={EXPENSE_NOTES_MAX}
          placeholder={t('COPY_ANY_ADDITIONAL_DETAILS')}
          {...register('notes')}
          className={`${FIELD_BASE_CLASS} border-border focus-visible:ring-focus-ring resize-none`}
        />
      </div>
    </>
  );
}
