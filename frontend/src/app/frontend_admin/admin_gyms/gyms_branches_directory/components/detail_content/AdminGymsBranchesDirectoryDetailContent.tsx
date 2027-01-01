"use client";
// RESPONSIBILITY: Renders the selected branch's feature-owned detail content for the requested detail view.
// DATA FLOW: feature data/state and user input → AdminGymsBranchesDirectoryDetailContent → accessible UI/events routed to owning hooks (admin_branches/branches_directory/components/detail_content/AdminGymsBranchesDirectoryDetailContent.tsx)

import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { ADMIN_GYMS_BRANCHES_DIRECTORY_ROUTES } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/config/admin_gyms_branches_directory.url_config';
import { BRANCH_PAYMENT_METHOD_STYLES, DEFAULT_BRANCH_CURRENCY_CODE } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/constants/AdminGymsBranchesDirectoryConstants';
import { AdminBranchesFormatCurrency } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/utils/AdminGymsBranchesDirectoryFormatCurrency';

import AdminBranchesDetailEmpty from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/components/detail_empty/AdminGymsBranchesDirectoryDetailEmpty';
import { ADMIN_BRANCH_STAFF_STATUS, ADMIN_BRANCH_STAFF_STATUS_LABEL_KEYS, ADMIN_BRANCH_STUDENT_STATUS, ADMIN_BRANCH_STUDENT_STATUS_LABEL_KEYS } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/constants/AdminGymsBranchesDirectoryConstants';
import type { AdminBranchesDetailContentProps } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/types/AdminGymsBranchesDirectoryDetailContentPropsTypes';
/**
 * AdminGymsBranchesDirectoryDetailContent renders the admin branches detail content UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 * @description AdminGymsBranchesDirectoryDetailContent: Renders the selected branch's feature-owned detail content for the requested detail view.
 * @dependencies Consumes AdminBranchesConstants, AdminBranchesFormatCurrency, AdminBranchesUiTypes, AdminBranchesTypes, AdminBranchesDetailEmpty.
 * @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view layer.
 */
export default function AdminGymsBranchesDirectoryDetailContent({ branch, view }: AdminBranchesDetailContentProps) {
  const locale = useLocale();
  const t = useTranslations();
  if (view === 'revenue') {
    const items = branch.revenueItems ?? [];
    return items.length ? (
      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-input p-3.5">
            <div>
              <Link href={`${ADMIN_GYMS_BRANCHES_DIRECTORY_ROUTES.financePayments}?search=${encodeURIComponent(item.label)}`} className="inline-flex min-h-11 items-center text-sm font-medium text-primary hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
                {item.label}
              </Link>
              <p className="text-xs text-secondary">{item.date}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`rounded-full px-2 py-0.5 text-xs ${BRANCH_PAYMENT_METHOD_STYLES[item.method] ?? 'bg-input text-secondary'}`} data-testid="branches-directory-branches-directory-detail-content-status-badge">{item.method}</span>
              <span className="font-bold text-success-text">{AdminBranchesFormatCurrency(item.amount, item.currency ?? branch.currency ?? DEFAULT_BRANCH_CURRENCY_CODE, locale)}</span>
            </div>
          </div>
        ))}
      </div>
    ) : <AdminBranchesDetailEmpty label={t('branches.admin_branches_detail_content.auto_71b0df7a57')} />;
  }

  if (view === 'expenses') {
    const items = branch.expenseItems ?? [];
    return items.length ? (
      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-input p-3.5">
            <div>
              <Link href={`${ADMIN_GYMS_BRANCHES_DIRECTORY_ROUTES.financeExpenses}?search=${encodeURIComponent(item.label)}`} className="inline-flex min-h-11 items-center text-sm font-medium text-primary hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
                {item.label}
              </Link>
              <p className="text-xs text-secondary">{item.category} · {item.date}</p>
            </div>
            <span className="font-bold text-danger-text">{AdminBranchesFormatCurrency(item.amount, item.currency ?? branch.currency ?? DEFAULT_BRANCH_CURRENCY_CODE, locale)}</span>
          </div>
        ))}
      </div>
    ) : <AdminBranchesDetailEmpty label={t('branches.admin_branches_detail_content.auto_9fe77cb956')} />;
  }

  if (view === 'staff') {
    const items = branch.staffList ?? [];
    return items.length ? (
      <div className="space-y-3">
        {items.map((member) => (
          <div key={member.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-input p-3.5">
            <div>
              <Link href={`${ADMIN_GYMS_BRANCHES_DIRECTORY_ROUTES.hrStaffManagement}?search=${encodeURIComponent(member.name)}`} className="inline-flex min-h-11 items-center text-sm font-medium text-primary hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
                {member.name}
              </Link>
              <p className="text-xs text-secondary">{member.role} · {member.shift}</p>
            </div>
            <span className={`rounded-full px-2 py-0.5 text-xs ${member.status === ADMIN_BRANCH_STAFF_STATUS.ACTIVE ? 'bg-success-bg text-success-text' : member.status === ADMIN_BRANCH_STAFF_STATUS.INACTIVE ? 'bg-danger-bg text-danger-text' : 'bg-warning-bg text-warning-text'}`} data-testid={`admin_branches-admin_branches-detail-content-staff-status-${member.id}`}>{member.status === ADMIN_BRANCH_STAFF_STATUS.ACTIVE ? t(ADMIN_BRANCH_STAFF_STATUS_LABEL_KEYS.ACTIVE) : member.status === ADMIN_BRANCH_STAFF_STATUS.INACTIVE ? t(ADMIN_BRANCH_STAFF_STATUS_LABEL_KEYS.INACTIVE) : t(ADMIN_BRANCH_STAFF_STATUS_LABEL_KEYS.ON_LEAVE)}</span>
          </div>
        ))}
      </div>
    ) : <AdminBranchesDetailEmpty label={t('branches.admin_branches_detail_content.auto_5ebf3ca704')} />;
  }

  const students = branch.studentList ?? [];
  return students.length ? (
    <div className="space-y-3">
      {students.map((student) => (
        <div key={student.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-input p-3.5">
          <div>
            <Link href={`${ADMIN_GYMS_BRANCHES_DIRECTORY_ROUTES.membersDirectory}?search=${encodeURIComponent(student.name)}`} className="inline-flex min-h-11 items-center text-sm font-medium text-primary hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
              {student.name}
            </Link>
            <p className="text-xs text-secondary">{student.plan} {t('branches.AdminBranchesDetailContent.text_joined')} {student.joinDate}</p>
          </div>
          <span className={`rounded-full px-2 py-0.5 text-xs ${student.status === ADMIN_BRANCH_STUDENT_STATUS.ACTIVE ? 'bg-success-bg text-success-text' : student.status === ADMIN_BRANCH_STUDENT_STATUS.FROZEN ? 'bg-info-bg text-info-text' : student.status === ADMIN_BRANCH_STUDENT_STATUS.INACTIVE ? 'bg-warning-bg text-warning-text' : 'bg-danger-bg text-danger-text'}`} data-testid={`admin_branches-admin_branches-detail-content-student-status-${student.id}`}>{student.status === ADMIN_BRANCH_STUDENT_STATUS.ACTIVE ? t(ADMIN_BRANCH_STUDENT_STATUS_LABEL_KEYS.ACTIVE) : student.status === ADMIN_BRANCH_STUDENT_STATUS.FROZEN ? t(ADMIN_BRANCH_STUDENT_STATUS_LABEL_KEYS.FROZEN) : student.status === ADMIN_BRANCH_STUDENT_STATUS.INACTIVE ? t(ADMIN_BRANCH_STUDENT_STATUS_LABEL_KEYS.INACTIVE) : t(ADMIN_BRANCH_STUDENT_STATUS_LABEL_KEYS.EXPIRED)}</span>
        </div>
      ))}
    </div>
  ) : <AdminBranchesDetailEmpty label={t('branches.admin_branches_detail_content.auto_bdbd7c154c')} />;
}
