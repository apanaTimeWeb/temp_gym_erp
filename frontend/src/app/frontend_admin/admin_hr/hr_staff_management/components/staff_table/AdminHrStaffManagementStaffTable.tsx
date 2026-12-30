"use client";
// RESPONSIBILITY: Renders the Admin HR staff list from the server-backed query, including URL-persisted sorting, pagination, row actions, and accessible row navigation.
// DATA FLOW: feature data/state and user input → AdminHrManagementStaffTable → accessible UI/events routed to owning hooks (admin_hr/hr_staff_management/components/staff_table/AdminHrManagementStaffTable.tsx)

import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { formatDate } from '@/app/frontend_admin/admin_hr/hr_staff_management/utils/AdminHrStaffManagementFormatters';

import { useAdminHrViewModel } from '@/app/frontend_admin/admin_hr/hr_staff_management/hooks/useAdminHrStaffManagementViewModel';
import type { AdminHrStaffSortKey } from '@/app/frontend_admin/admin_hr/hr_staff_management/types/AdminHrStaffManagementTypes';
import type { AdminHrSortDirection } from '@/app/frontend_admin/admin_hr/hr_staff_management/types/AdminHrStaffManagementSortTypes';
import { Edit2, Trash2, CheckCircle2, Ban, PlayCircle } from 'lucide-react';
import { STAFF_TABLE_HEADERS, STAFF_TABLE_HEADER_LABEL_KEYS, HR_ITEMS_PER_PAGE } from '@/app/frontend_admin/admin_hr/hr_staff_management/constants/AdminHrStaffManagementConstants';
import AdminNavigationLayoutPagination from '@/app/frontend_admin/admin_hr/hr_staff_management/components/AdminHrStaffManagementPagination';
import { displayValue } from '@/app/frontend_admin/admin_hr/hr_staff_management/utils/AdminHrStaffManagementDisplayValue';
import { maskSensitiveData } from '@/app/frontend_admin/admin_hr/hr_staff_management/utils/AdminHrStaffManagementMaskSensitiveData';
import { maskAdminHrEmail } from '@/app/frontend_admin/admin_hr/hr_staff_management/utils/AdminHrStaffManagementMaskEmail';
import { AdminHrFormatCurrency } from '@/app/frontend_admin/admin_hr/hr_staff_management/utils/AdminHrStaffManagementFormatCurrency';

import AdminHrEmptyState from '@/app/frontend_admin/admin_hr/hr_staff_management/components/empty_state/AdminHrStaffManagementEmptyState';
import AdminHrStaffSortIndicator from '@/app/frontend_admin/admin_hr/hr_staff_management/components/staff_table/AdminHrStaffManagementStaffSortIndicator';
import { CopyButton } from '@/components/ui/CopyButton';
import { ADMIN_HR_STAFF_MANAGEMENT_ROUTES } from '@/app/frontend_admin/admin_hr/hr_staff_management/config/admin_hr_staff_management.url_config';

const TABLE_COLUMN_COUNT = 8;

const STAFF_SORT_KEYS: Partial<Record<string, AdminHrStaffSortKey>> = {
  Name: 'name',
  Branch: 'branch',
  Role: 'role',
  Phone: 'phone',
  Salary: 'salary',
  Joined: 'joinDate',
};


/**
 * AdminHrManagementStaffTable renders the admin hr staff table UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 * @description AdminHrManagementStaffTable: Renders the Admin HR staff list from the server-backed query, including URL-persisted sorting, pagination, row actions, and accessible row navigation.
 * @dependencies Consumes AdminHrFormatters, useAdminHrViewModel, AdminHrTypes, AdminHrSortTypes, AdminHrConstants.
 * @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view layer.
 */
export default function AdminHrManagementStaffTable() {
  const locale = useLocale();
  const t = useTranslations();

  const {
    staff, status, debouncedSearch, currentPage, setCurrentPage, totalStaff,
    staffSortKey, staffSortDir, setStaffSort, openEdit, openProfile, deleteStaff, toggleStaffStatus,
  } = useAdminHrViewModel();

  const handleSort = (key: AdminHrStaffSortKey) => {
    const nextDirection: AdminHrSortDirection = staffSortKey === key && staffSortDir === 'asc' ? 'desc' : 'asc';
    setStaffSort(key, nextDirection);
  };

  const renderHeader = (header: string) => {
    const key = STAFF_SORT_KEYS[header];
    const label = t(STAFF_TABLE_HEADER_LABEL_KEYS[header] ?? header);
    if (!key) return <span>{label}</span>;
    return (
      <button
        type="button"
        onClick={() => handleSort(key)}
        className="motion-safe:transition-all motion-safe:duration-base ease-in-out inline-flex min-h-11 items-center gap-1.5 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded focus-visible:ring-offset-2 focus-visible:ring-offset-page min-w-11 motion-safe:active:scale-95"
        aria-label={t('admin_hr_staff_table.auto_sortBy', { header })}
         data-testid="admin_hr-admin_hr-staff-table-click">
        {label}
        <AdminHrStaffSortIndicator active={staffSortKey === key} direction={staffSortDir} />
      </button>
    );
  };

  if (status === 'pending') {
    return (
      <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
        <div className="md:overflow-x-auto md:max-h-160 md:overflow-auto">
          <table className="w-full md:min-w-200 border-collapse">
            <thead className="sticky top-0 z-10 bg-floating text-secondary">
              <tr className="border-b border-border">
                {STAFF_TABLE_HEADERS.map((header, idx) => (
                  <th
                    key={header}
                    aria-sort={STAFF_SORT_KEYS[header] && staffSortKey === STAFF_SORT_KEYS[header] ? (staffSortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                    className={`text-start text-xs font-semibold uppercase tracking-wider px-4 py-3 whitespace-nowrap ${
                      idx === 0 ? 'max-md:static md:sticky md:start-0 z-10 bg-floating md:border-e md:border-border' : ''
                    }`}
                  >
                    {renderHeader(header)}
                  </th>
                ))}
                <th className="text-end text-xs font-semibold uppercase tracking-wider px-4 py-3 whitespace-nowrap">
                  {t('hr.admin_hr_staff_table.text_c3cd636a58')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {['staff-skeleton-1','staff-skeleton-2','staff-skeleton-3','staff-skeleton-4','staff-skeleton-5'].map((key) => (
                <tr key={key} className="motion-safe:animate-pulse">
                  <td className="max-md:static md:sticky md:start-0 bg-card md:border-e md:border-border px-4 py-4"><div className="h-4 bg-skeleton-base rounded w-24 mb-1" /><div className="h-3 bg-skeleton-base rounded w-32" /></td>
                  <td className="px-4 py-4"><div className="h-4 bg-skeleton-base rounded w-20" /></td><td className="px-4 py-4"><div className="h-4 bg-skeleton-base rounded w-24" /></td><td className="px-4 py-4"><div className="h-4 bg-skeleton-base rounded w-16" /></td><td className="px-4 py-4"><div className="h-4 bg-skeleton-base rounded w-24" /></td><td className="px-4 py-4"><div className="h-4 bg-skeleton-base rounded w-20" /></td><td className="px-4 py-4"><div className="h-4 bg-skeleton-base rounded w-24" /></td><td className="px-4 py-4"><div className="h-6 bg-skeleton-base rounded w-16 ms-auto" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
      <div className="md:overflow-x-auto md:max-h-160 md:overflow-auto">
        <table data-admin-responsive-table className="w-full md:min-w-200 text-start border-collapse">
          <thead className="sticky top-0 z-10 bg-floating text-secondary">
            <tr className="border-b border-border">
              {STAFF_TABLE_HEADERS.map((header, idx) => (
                <th
                  key={header}
                  aria-sort={STAFF_SORT_KEYS[header] && staffSortKey === STAFF_SORT_KEYS[header] ? (staffSortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                  className={`text-start text-xs font-semibold uppercase tracking-wider px-4 py-3 whitespace-nowrap ${
                    idx === 0 ? 'max-md:static md:sticky md:start-0 z-10 bg-floating md:border-e md:border-border' : ''
                  }`}
                >
                  {renderHeader(header)}
                </th>
              ))}
              <th className="text-end text-xs font-semibold uppercase tracking-wider px-4 py-3 whitespace-nowrap">
                {t('hr.admin_hr_staff_table.text_c3cd636a58')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {staff.map((member , __testIdIndex93) => (
              <tr key={member.id} className="hover:bg-surface-hover motion-safe:transition-colors group" data-testid={`admin_hr-admin_hr-staff-table-row-map93-${__testIdIndex93}`}>
                <td data-label={t('hr.static.full_name')} className="max-md:static md:sticky md:start-0 bg-card group-hover:bg-surface-hover md:border-e md:border-border px-4 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center font-bold text-sm bg-primary-subtle text-primary" aria-hidden="true">
                      {(member.name || '?').charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <button type="button" className="min-h-11 min-w-0 inline-flex items-center text-sm font-medium text-primary text-start underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded" aria-label={t('admin_hr_staff_table.auto_openProfile', { name: member.name || t('hr.admin_hr_staff_table.remaining_staffMember') })} onClick={() => openProfile(member)} data-testid={`admin_hr-admin_hr-staff-table-open-profile-map93-${__testIdIndex93}`}>{displayValue(member.name)}</button>
                        {member.name && <CopyButton text={member.name} label={member.name} />}
                      </div>
                      <p className="text-xs text-secondary break-all">{maskAdminHrEmail(member.email)}</p>
                    </div>
                  </div>
                </td>
                <td data-label={t('hr.static.branch')} className="px-4 py-3 text-sm text-secondary">
                  {member.role.trim().toUpperCase() === 'MANAGER' && member.assignedBranches && member.assignedBranches.length > 0 ? (
                    <div className="flex flex-col">
                      <Link
                        href={ADMIN_HR_STAFF_MANAGEMENT_ROUTES.branchDirectorySearch(member.branch || member.primaryBranchId || member.assignedBranches[0] || '')}
                        className="min-h-11 inline-flex items-center font-medium text-text-primary hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                      >
                        {displayValue(member.branch || member.primaryBranchId || member.assignedBranches[0])}
                      </Link>
                      {member.assignedBranches.length > 1 && <span className="text-xs bg-primary-subtle text-primary px-1.5 py-0.5 rounded-full mt-1 w-max" data-testid="hr-management-hr-management-staff-table-status-badge">+{member.assignedBranches.length - 1} {t('hr.admin_hr_staff_table.text_4bab2d8fe1')}</span>}
                    </div>
                  ) : member.branch ? (
                    <Link
                      href={ADMIN_HR_STAFF_MANAGEMENT_ROUTES.branchDirectorySearch(member.branch)}
                      className="min-h-11 inline-flex items-center text-secondary hover:text-primary hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                    >
                      {displayValue(member.branch)}
                    </Link>
                  ) : displayValue(member.branch)}
                </td>
                <td data-label={t('hr.static.role')} className="px-4 py-3 text-sm text-text-primary">{displayValue(member.role)}</td>
                <td data-label={t('hr.static.status')} className="px-4 py-3">{member.isActive === false ? <span className="inline-flex w-fit items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-danger text-on-danger border border-border whitespace-nowrap" data-testid={`admin_hr-adminhrstafftable-status-1-map93-${__testIdIndex93}-2`}><Ban size={18} strokeWidth={2}/> {t('hr.admin_hr_staff_table.text_794696a720')}</span> : <span className="inline-flex w-fit items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-success text-on-success border border-border whitespace-nowrap" data-testid={`admin_hr-adminhrstafftable-status-2-map93-${__testIdIndex93}-3`}><CheckCircle2 size={18} strokeWidth={2}/> {t('hr.admin_hr_staff_table.text_a733b809d2')}</span>}</td>
                <td data-label={t('hr.static.phone')} className="px-4 py-3 text-sm text-secondary tabular-nums whitespace-nowrap">{maskSensitiveData(member.phone)}</td><td data-label={t('hr.static.monthly_salary')} className="px-4 py-3 text-sm font-medium text-success-text tabular-nums whitespace-nowrap">{AdminHrFormatCurrency(member.salary, member.currency, locale)}</td><td data-label={t('hr.static.join_date')} className="px-4 py-3 text-sm text-secondary tabular-nums whitespace-nowrap">{member.joinDate ? formatDate(member.joinDate, locale) : displayValue(null)}</td>
                <td data-label={t('hr.admin_hr_staff_table.text_c3cd636a58')} className="px-4 py-3 md:text-end"><div className="flex items-center md:justify-end gap-1"><button type="button" onClick={(event) => { event.stopPropagation(); toggleStaffStatus(member); }} className={`focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 min-w-11 inline-flex items-center justify-center p-1.5 rounded-lg motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${member.isActive === false ? 'text-success-text hover:bg-success-bg' : 'text-danger-text hover:bg-surface-hover'}`} title={member.isActive === false ? t('hr.admin_hr_staff_table.auto_bb39318850') : t('hr.admin_hr_staff_table.auto_6e2128b7ff')} aria-label={member.isActive === false ? t('admin_hr_staff_table.auto_activate', { name: member.name }) : t('admin_hr_staff_table.auto_suspend', { name: member.name })} data-testid={`admin_hr-admin_hr-staff-table-click-3-map93-${__testIdIndex93}-4`}>{member.isActive === false ? <PlayCircle size={18}  strokeWidth={2}/> : <Ban size={18}  strokeWidth={2}/>}</button><button type="button" onClick={(event) => { event.stopPropagation(); openEdit(member); }} className="min-h-11 min-w-11 inline-flex items-center justify-center p-1.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors text-secondary hover:text-primary hover:bg-surface-hover" title={t('hr.admin_hr_staff_table.text_5301648dcf')} aria-label={t('admin_hr_staff_table.auto_edit', { name: member.name })} data-testid={`admin_hr-admin_hr-staff-table-click-4-map93-${__testIdIndex93}-5`}><Edit2 size={18}  strokeWidth={2}/></button><button type="button" onClick={(event) => { event.stopPropagation(); deleteStaff(member.id); }} className="min-h-11 min-w-11 inline-flex items-center justify-center p-1.5 rounded motion-safe:transition-colors text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" title={t('hr.admin_hr_staff_table.text_f6fdbe48dc')} aria-label={t('admin_hr_staff_table.auto_delete', { name: member.name })} data-testid={`admin_hr-admin_hr-staff-table-click-5-map93-${__testIdIndex93}-6`}><Trash2 size={18}  strokeWidth={2}/></button></div></td>
              </tr>
            ))}
            {staff.length === 0 && <tr><td colSpan={TABLE_COLUMN_COUNT}><AdminHrEmptyState title={debouncedSearch ? t('hr.admin_hr_staff_table.auto_c1a046164d') : t('hr.admin_hr_staff_table.auto_d5794e6b06')} description={debouncedSearch ? t('hr.admin_hr_staff_table.auto_47d7de0a0f') : t('hr.admin_hr_staff_table.auto_9af622863d')} /></td></tr>}
          </tbody>
        </table>
      </div>
      <div className="border-t border-border p-4 bg-floating">
        <AdminNavigationLayoutPagination currentPage={currentPage} totalPages={Math.max(1, Math.ceil(totalStaff / HR_ITEMS_PER_PAGE))} totalItems={totalStaff} itemsPerPage={HR_ITEMS_PER_PAGE} onPageChange={setCurrentPage} />
      </div>
    </div>
  );
}
