// RESPONSIBILITY: Presents identity and status inputs for the member create/edit form.
'use client';

import { useTranslations } from 'next-intl';
import { Controller } from 'react-hook-form';
import ManagerSearchableDropdown from '@/components/ui/manager_searchable_dropdown/ManagerSearchableDropdown';
import { GENDER_OPTIONS, MEMBER_EDIT_STATUS_OPTIONS } from '@/app/frontend_manager/manager_members/members_directory/constants/manager_members_directory_shared.constants';
import { MEMBER_ACTIVE_STATUS } from '@/app/frontend_manager/manager_members/members_directory/constants/manager_members_directory.constants';
import type { MemberFormValues } from '@/app/frontend_manager/manager_members/members_directory/schemas/manager_members_directory_form.schemas';
import type { useManagerMembersDirectoryModalForm } from '@/app/frontend_manager/manager_members/members_directory/hooks/useManagerMembersDirectoryModalForm';
type FormState = ReturnType<typeof useManagerMembersDirectoryModalForm>;

type Props = { formState: FormState; editId: string | null };
export default function ManagerMembersDirectoryModalIdentityFields({ formState, editId }: Props) {
  const t = useTranslations('MANAGER_MEMBERS_DIRECTORY');
  const { useFormReturn, register, errors } = formState;
  return (
    <>
            {[
              { label: t("COPY_FULL_NAME"), key: 'name', type: 'text', placeholder: t("TEXT_PLACEHOLDER_FULL_NAME"), fullWidth: true },
              { label: t("COPY_EMAIL_1"), key: 'email', type: 'email', placeholder: t("TEXT_PLACEHOLDER_EMAIL") },
              { label: t("COPY_PHONE"), key: 'phone', type: 'tel', placeholder: t("TEXT_PLACEHOLDER_PHONE") },
              { label: t("COPY_AADHAAR_NO"), key: 'aadhaar', type: 'tel', placeholder: t("TEXT_PLACEHOLDER_AADHAAR") },
              { label: t("COPY_ADDRESS_1"), key: 'address', type: 'text', placeholder: t("TEXT_PLACEHOLDER_ADDRESS"), fullWidth: true },
            ].map((f, mapIndex) => {
              const fieldError = errors[f.key as keyof MemberFormValues];
              const maxLength = f.key === 'aadhaar' ? 12 : f.type === 'tel' ? 10 : f.key === 'email' ? 254 : f.key === 'name' ? 120 : f.key === 'address' ? 500 : undefined;
              const fieldId = `manager-managermembersmodal-field-${f.key}`;
              const errorId = `${fieldId}-error`;
              return (
              <div key={f.key} className={f.fullWidth ? 'sm:col-span-2' : ''}>
                <label htmlFor={fieldId} className="block text-sm font-medium text-text-secondary mb-0.5">{f.label}</label>
                <input id={fieldId} className={`w-full min-h-11 border rounded-xl px-4 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-page bg-input text-text-primary motion-safe:transition-colors motion-safe:duration-base ${
                    fieldError ? 'border-danger focus-visible:ring-danger' : 'border-border-input focus-visible:ring-focus-ring'
                  }`} data-testid={`manager_members-members-managermembersmodal-input-primary-${mapIndex}`}
                  type={f.type}
                  placeholder={f.placeholder}
                  maxLength={maxLength}
                  aria-invalid={fieldError ? 'true' : undefined}
                  aria-describedby={fieldError ? errorId : undefined}
                  onKeyDown={f.type === 'tel' ? (e) => {
                    if (['e', 'E', '-', '+', '.'].includes(e.key)) e.preventDefault();
                    if (e.key.length === 1 && !/^[0-9]$/.test(e.key) && !e.ctrlKey && !e.metaKey) e.preventDefault();
                  } : undefined}
                  {...register(f.key as keyof MemberFormValues)}
                />
                {fieldError && (
                  <p id={errorId} role="alert" className="text-danger-text text-xs mt-1.5">{fieldError.message as string}</p>
                )}
              </div>
              );
            })}

            <div>
              <label className="block text-sm font-medium text-text-secondary mb-0.5">{t("COPY_GENDER_2")}</label>
              <Controller
                name="gender"
                control={useFormReturn.control}
                render={({ field }) => (
                  <ManagerSearchableDropdown ariaLabel={t("COPY_GENDER_2")} dataTestId="manager_members-managermembersmodal-managersearchabledropdown-1"
                    value={field.value || ''}
                    onChange={field.onChange}
                    options={GENDER_OPTIONS.map((option) => ({ ...option, label: t(option.labelKey) }))}
                   data-testid="manager_members-managermembersmodal-searchable-dropdown-1"/>
                )}
              />
            </div>
            
            {editId && (
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-0.5">{t("COPY_MEMBER_STATUS")}</label>
                <Controller
                  name="status"
                  control={useFormReturn.control}
                  render={({ field }) => (
                    <ManagerSearchableDropdown ariaLabel={t("COPY_MEMBER_STATUS")} dataTestId="manager_members-managermembersmodal-managersearchabledropdown-2"
                      value={field.value || MEMBER_ACTIVE_STATUS}
                      onChange={field.onChange}
                      options={MEMBER_EDIT_STATUS_OPTIONS.map((option) => ({ ...option, label: t(option.labelKey) }))}
                     data-testid="manager_members-managermembersmodal-searchable-dropdown-2"/>
                  )}
                />
              </div>
            )}

    </>
  );
}
