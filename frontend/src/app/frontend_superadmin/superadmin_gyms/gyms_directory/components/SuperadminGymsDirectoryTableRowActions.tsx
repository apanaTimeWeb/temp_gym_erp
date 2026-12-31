'use client';

// RESPONSIBILITY: Renders the sticky row action cell: status toggle, edit, and kebab menu.

import React from 'react';
import Link from 'next/link';
import { Power, Pencil, MoreVertical, History, LogIn, Trash2, ExternalLink, Receipt } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { SUPERADMIN_GYMS_DIRECTORY_ROUTES } from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/config/superadmin_gyms_directory.url_config';

import type { Tenant } from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/types/SuperadminGymsDirectoryTenantTypes';

export interface SuperadminGymsDirectoryTableRowActionsProps {
  gym: Tenant;
  scrolledRight: boolean;
  isKebabActive: boolean;
  openUpwards: boolean;
  kebabRef: React.RefObject<HTMLDivElement | null>;
  handleStatusButtonClick: (e: React.MouseEvent, gym: Tenant) => void;
  handleOpenEditModal: (e: React.MouseEvent, gym: Tenant) => void;
  handleOpenHistoryAction: (e: React.MouseEvent, gym: Tenant) => void;
  handleLoginAs: (e: React.MouseEvent, gym: Tenant) => void;
  handleDeleteClick: (e: React.MouseEvent, gym: Tenant) => void;
  setActiveKebabId: React.Dispatch<React.SetStateAction<string | null>>;
  activeKebabId: string | null;
}

/**
 * @description Row action controls with live handlers, accessible names, and token styling.
 * @dependencies Uses module route config for detail and billing links.
 * @edge-case Keeps nested actions from triggering the row click.
 */
export function SuperadminGymsDirectoryTableRowActions({
  gym,
  scrolledRight,
  isKebabActive,
  openUpwards,
  kebabRef,
  handleStatusButtonClick,
  handleOpenEditModal,
  handleOpenHistoryAction,
  handleLoginAs,
  handleDeleteClick,
  setActiveKebabId,
  activeKebabId,
}: SuperadminGymsDirectoryTableRowActionsProps) {
  const t = useTranslations('superadmin_gyms');
  const gymDisplayName = gym.gymName || '—';

  return (
    <td
      className={`sticky-right-cell bg-floating ${isKebabActive ? 'z-40' : 'z-10'} p-2 text-center w-44 min-w-44 max-w-44 border-b border-s border-border motion-safe:transition-shadow motion-safe:duration-fast ${
        scrolledRight ? 'shadow-card' : ''
      }`}
    >
      <div className="flex items-center justify-center gap-1.5">
        {gym.accessStatus === 'ACTIVE' ? (
          <button
            type="button"
            onClick={(e) => handleStatusButtonClick(e, gym)}
            aria-label={t('ui.suspend_gym_aria', { name: gymDisplayName })}
            title={t('ui.suspend_gym_aria', { name: gymDisplayName })}
            className="h-11 w-11 p-1.5 text-danger-text hover:bg-danger-bg border border-danger rounded-lg motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer flex items-center justify-center shrink-0"
          >
            <Power size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={(e) => handleStatusButtonClick(e, gym)}
            aria-label={t('ui.activate_gym_aria', { name: gymDisplayName })}
            title={t('ui.activate_gym_aria', { name: gymDisplayName })}
            className="h-11 w-11 p-1.5 text-success-text hover:bg-success-bg border border-success rounded-lg motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer flex items-center justify-center shrink-0"
          >
            <Power size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        )}

        <button
          type="button"
          onClick={(e) => handleOpenEditModal(e, gym)}
          aria-label={t('ui.edit_gym_aria', { name: gymDisplayName })}
          title={t('ui.edit_gym_aria', { name: gymDisplayName })}
          className="h-11 w-11 p-1.5 text-text-secondary hover:text-text-primary hover:bg-surface-hover border border-border rounded-lg motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer flex items-center justify-center shrink-0"
        >
          <Pencil size={18} strokeWidth={2} aria-hidden="true" />
        </button>

        <div ref={activeKebabId === gym.id ? kebabRef : undefined} className="relative">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setActiveKebabId((prev) => (prev === gym.id ? null : gym.id));
            }}
            aria-label={t('ui.more_actions_aria', { name: gymDisplayName })}
            aria-expanded={activeKebabId === gym.id}
            title={t('ui.more_actions')}
            className="h-11 w-11 p-1.5 text-text-secondary hover:text-text-primary hover:bg-surface-hover border border-border rounded-lg motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer flex items-center justify-center shrink-0"
          >
            <MoreVertical size={18} strokeWidth={2} className="pointer-events-none" aria-hidden="true" />
          </button>

          {activeKebabId === gym.id && (
            <div
              onClick={(e) => e.stopPropagation()}
              className={`absolute end-0 ${
                openUpwards ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
              } w-48 bg-popover border border-border rounded-xl shadow-dialog p-1 z-40`}
            >
              <Link
                href={SUPERADMIN_GYMS_DIRECTORY_ROUTES.DETAIL_LEAF(gym.id)}
                onClick={() => setActiveKebabId(null)}
                className="w-full flex items-center gap-2 px-3 py-2 min-h-11 text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              >
                <ExternalLink size={18} strokeWidth={2} aria-hidden="true" />
                <span>{t('ui.view_gym_details')}</span>
              </Link>

              <Link
                href={SUPERADMIN_GYMS_DIRECTORY_ROUTES.BILLING_INVOICES}
                onClick={() => setActiveKebabId(null)}
                className="w-full flex items-center gap-2 px-3 py-2 min-h-11 text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              >
                <Receipt size={18} strokeWidth={2} aria-hidden="true" />
                <span>{t('ui.view_invoices')}</span>
              </Link>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveKebabId(null);
                  handleOpenHistoryAction(e, gym);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 min-h-11 text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              >
                <History size={18} strokeWidth={2} aria-hidden="true" />
                <span>{t('ui.audit_history')}</span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveKebabId(null);
                  handleLoginAs(e, gym);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 min-h-11 text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              >
                <LogIn size={18} strokeWidth={2} aria-hidden="true" />
                <span>{t('ui.login_as_admin')}</span>
              </button>

              <div className="my-1 border-t border-border" />

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveKebabId(null);
                  handleDeleteClick(e, gym);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 min-h-11 text-xs font-semibold text-danger-text hover:bg-danger-bg rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              >
                <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
                <span>{t('ui.delete_gym_326630c6')}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </td>
  );
}

export default SuperadminGymsDirectoryTableRowActions;
