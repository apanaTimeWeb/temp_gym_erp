"use client";
// RESPONSIBILITY: Renders the slide-in profile drawer for a selected member showing full details.
// DATA FLOW: feature data/state and user input → AdminMembersDirectoryProfileDrawer → accessible UI/events routed to owning hooks (admin_members/members_directory/components/profile_drawer/AdminMembersDirectoryProfileDrawer.tsx)

import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { MEMBER_STATUS_LABEL_KEYS, MEMBER_STATUS_STYLES } from '@/app/frontend_admin/admin_members/members_directory/constants/AdminMembersDirectoryConstants';
import { formatDate } from '@/app/frontend_admin/admin_members/members_directory/utils/AdminMembersDirectoryFormatters';

import { X, Phone, Mail, Building2, Calendar, IndianRupee, User, HeartPulse, ShieldAlert, Dumbbell, MapPin, PhoneCall, MessageCircle } from 'lucide-react';
import type { AdminMembersProfileDrawerProps } from '@/app/frontend_admin/admin_members/members_directory/types/AdminMembersDirectoryProfileDrawerTypes';
import { AdminMembersFormatCurrency } from '@/app/frontend_admin/admin_members/members_directory/utils/AdminMembersDirectoryFormatCurrency';

import { displayValue } from '@/app/frontend_admin/admin_members/members_directory/utils/AdminMembersDirectoryDisplayValue';
import { ADMIN_MEMBERS_DIRECTORY_ROUTES } from '@/app/frontend_admin/admin_members/members_directory/config/admin_members_directory.url_config';


/**
 * AdminMembersDirectoryProfileDrawer renders the admin members profile drawer UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 * @description AdminMembersDirectoryProfileDrawer: Renders the slide-in profile drawer for a selected member showing full details.
 * @dependencies Consumes AdminMembersFormatters, AdminMembersProfileDrawerTypes, AdminMembersFormatCurrency, AdminNavigationLayoutDisplayValue, AdminMembersTypes.
 * @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view layer.
 */
export default function AdminMembersDirectoryProfileDrawer({ member, status, error, onRetry, onClose }: AdminMembersProfileDrawerProps) {
  const locale = useLocale();
  const t = useTranslations();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });
  useEffect(() => {
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); onCloseRef.current(); return; }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const controls = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), [tabindex="0"]'));
      if (!controls.length) { event.preventDefault(); dialogRef.current.focus(); return; }
      const first = controls[0]; const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => { document.removeEventListener('keydown', onKeyDown); previouslyFocused?.focus(); };
  }, []);

  return (
    <>
      <div aria-hidden="true" className="fixed inset-0 bg-overlay-backdrop backdrop-blur-sm z-30" onClick={onClose}  data-testid="admin_members-admin_members-profile-drawer-control"/>
      <div ref={dialogRef} data-admin-dialog="true" role="dialog" aria-modal="true" aria-labelledby="admin-members-profile-drawer-title" tabIndex={-1} className="fixed end-0 top-0 h-full w-full max-w-md bg-overlay border-s border-border z-30 flex flex-col shadow-dialog" data-testid="admin_members-admin_members-profile-drawer-control-2">
        <div className="shrink-0 flex items-center justify-between p-5 border-b border-border">
          <h2 id="admin-members-profile-drawer-title" className="font-bold text-text-primary text-lg">{t('members.admin_members_profile_drawer.text_75caff26c6')}</h2>
          <button ref={closeRef} type="button" data-admin-dialog-close="true"
            onClick={onClose}
            className="min-h-11 min-w-11 w-8 h-8 rounded-lg bg-input hover:bg-surface-hover flex items-center justify-center motion-safe:transition-all motion-safe:duration-base ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:active:scale-95"
            aria-label={t('members.admin_members_profile_drawer.text_c32c06424e')}
           data-testid="admin_members-admin_members-profile-drawer-control-3">
            <X size={18} className="text-secondary"  strokeWidth={2}/>
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto custom-scrollbar p-5 space-y-5">
          {status === 'pending' && !member ? (
            <div role="status" aria-live="polite" aria-busy="true" aria-label={t('members.AdminAuditRepair.profileLoading')} data-testid="admin_members-admin_members-profile-drawer-loading" className="space-y-4">
              <span className="sr-only">{t('members.AdminAuditRepair.profileLoading')}</span>
              <div aria-hidden="true" className="h-16 w-16 rounded-2xl bg-skeleton-base motion-safe:animate-pulse" />
              <div aria-hidden="true" className="h-5 w-40 rounded bg-skeleton-base motion-safe:animate-pulse" />
              <div aria-hidden="true" className="h-24 rounded-xl border border-border bg-card motion-safe:animate-pulse" />
              <div aria-hidden="true" className="h-32 rounded-xl border border-border bg-card motion-safe:animate-pulse" />
            </div>
          ) : status === 'error' ? (
            <div role="alert" className="rounded-xl border border-border bg-danger-bg p-4 text-sm text-danger-text" data-testid="admin_members-admin_members-profile-drawer-error">
              <p>{error || t('members.AdminAuditRepair.profileFailed')}</p>
              <button type="button" onClick={onRetry} className="mt-2 min-h-11 min-w-11 rounded-lg px-3 font-semibold text-primary-text underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" data-testid="members-directory-members-directory-profile-drawer-on-retry">{t('members.AdminAuditRepair.retryProfile')}</button>
            </div>
          ) : member ? (
          <>
          {/* Avatar + Name */}
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-primary-subtle flex items-center justify-center text-primary-text text-2xl font-bold border border-border">
              {member.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h3 className="text-lg font-bold text-text-primary">{member.name}</h3>
              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${MEMBER_STATUS_STYLES[member.status] ?? 'bg-input text-secondary'}`} data-testid="members-directory-members-directory-profile-drawer-status-badge">
                  {MEMBER_STATUS_LABEL_KEYS[member.status] ? t(MEMBER_STATUS_LABEL_KEYS[member.status] as string) : member.status}
                </span>
                {member.isBlacklisted && (
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-danger text-on-danger">
                    {t('admin_members_directory_ui.blacklistedBadge')}
                  </span>
                )}
                {member.bloodGroup && (
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-danger-bg text-danger-text border border-border">
                    <span aria-hidden="true">🩸</span> {member.bloodGroup}
                  </span>
                )}
                {member.isPT && (
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-primary-subtle text-primary-text border border-border">
                    {t('admin_members_directory_ui.ptTraineeBadge')}
                  </span>
                )}
              </div>
            </div>
          </div>

          {member.isBlacklisted && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-danger-bg border border-danger text-danger-text">
              <ShieldAlert size={18} strokeWidth={2} className="shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wide">{t('admin_members_directory_ui.blacklistedMemberHeading')}</p>
                <p className="text-xs text-danger-text mt-0.5">{member.blacklistReason || t('admin_members_directory_ui.blacklistedDefaultReason')}</p>
              </div>
            </div>
          )}

          {/* Contact */}
          <div className="bg-input rounded-xl border border-border p-4 space-y-3">
            <p className="text-xs font-semibold text-secondary uppercase tracking-wider">{t('members.admin_members_profile_drawer.text_e873f4db37')}</p>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Phone size={18} className="text-secondary flex-shrink-0" strokeWidth={2}/>
                <span className="text-sm text-text-primary">{displayValue(member.phone)}</span>
              </div>
              {member.phone && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <a href={`tel:${member.phone.replace(/[^0-9+]/g, '')}`} className="min-h-11 min-w-11 inline-flex items-center justify-center p-1.5 rounded-lg bg-card hover:bg-surface-hover text-secondary hover:text-primary-text motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" title={t('admin_members_directory_ui.callTitle')} aria-label={t('admin_members_directory_ui.callAria', { phone: member.phone })}><PhoneCall size={18} strokeWidth={2} aria-hidden="true" /></a>
                  <a href={`https://wa.me/${member.phone.replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener noreferrer" className="min-h-11 min-w-11 inline-flex items-center justify-center p-1.5 rounded-lg bg-success-bg hover:opacity-90 text-success-text motion-safe:transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" title={t('admin_members_directory_ui.whatsappTitle')} aria-label={t('admin_members_directory_ui.whatsappAria', { phone: member.phone })}><MessageCircle size={18} strokeWidth={2} aria-hidden="true" /></a>
                </div>
              )}
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Mail size={18} className="text-secondary flex-shrink-0" strokeWidth={2}/>
                <span className="text-sm text-text-primary truncate">{displayValue(member.email)}</span>
              </div>
              {member.email && (
                <a
                  href={`mailto:${member.email}`}
                  className="min-h-11 min-w-11 inline-flex items-center justify-center p-1.5 rounded-lg bg-card hover:bg-surface-hover text-secondary hover:text-primary-text motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring shrink-0"
                  title={t('admin_members_directory_ui.emailTitle')}
                  aria-label={t('admin_members_directory_ui.emailAria', { email: member.email })}
                >
                  <Mail size={18} strokeWidth={2} aria-hidden="true" />
                </a>
              )}
            </div>
            <div className="flex items-center gap-3">
              <User size={18} className="text-secondary flex-shrink-0"  strokeWidth={2}/>
              <span className="text-sm text-text-primary">{displayValue(member.gender)}</span>
            </div>
            {member.dateOfBirth && (
              <div className="flex items-center gap-3">
                <Calendar size={18} className="text-secondary flex-shrink-0" strokeWidth={2}/>
                <span className="text-sm text-text-primary">{t('admin_members_directory_ui.dobPrefix')} {formatDate(member.dateOfBirth, locale)}</span>
              </div>
            )}
            {member.address && (
              <div className="flex items-start gap-3">
                <MapPin size={18} className="text-secondary flex-shrink-0 mt-0.5" strokeWidth={2}/>
                <span className="text-sm text-text-primary break-words">{member.address}</span>
              </div>
            )}
          </div>

          {/* Membership & Coaching */}
          <div className="bg-input rounded-xl border border-border p-4 space-y-3">
            <p className="text-xs font-semibold text-secondary uppercase tracking-wider">{t('members.admin_members_profile_drawer.text_53bc9670e7')}</p>
            <div className="flex items-center gap-3">
              <Building2 size={18} className="text-secondary flex-shrink-0"  strokeWidth={2}/>
              <Link
                href={ADMIN_MEMBERS_DIRECTORY_ROUTES.branchDirectorySearch(member.branchName)}
                className="min-h-11 inline-flex items-center text-sm text-text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                title={t('admin_members_directory_ui.viewBranchTitle', { branch: member.branchName })}
              >
                {member.branchName}
              </Link>
            </div>
            <div className="flex items-center gap-3">
              <Calendar size={18} className="text-secondary flex-shrink-0"  strokeWidth={2}/>
              <div>
                <span className="text-sm text-text-primary">{displayValue(member.planName)}</span>
                <p className="text-xs text-secondary mt-0.5">
                  {formatDate(member.joinDate, locale)} → {formatDate(member.expiryDate, locale)}
                </p>
              </div>
            </div>
            {member.assignedTrainerName && (
              <div className="flex items-center gap-3">
                <Dumbbell size={18} className="text-primary flex-shrink-0" strokeWidth={2}/>
                <div>
                  <span className="text-xs text-secondary block">{t('admin_members_directory_ui.assignedTrainerLabel')}</span>
                  <Link
                    href={ADMIN_MEMBERS_DIRECTORY_ROUTES.staffManagementSearch(member.assignedTrainerName)}
                    className="min-h-11 inline-flex items-center text-sm font-semibold text-text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                    title={t('admin_members_directory_ui.viewTrainerTitle', { trainer: member.assignedTrainerName })}
                  >
                    {member.assignedTrainerName}
                  </Link>
                </div>
              </div>
            )}
            {member.pendingAmount > 0 && (
              <div className="flex items-center justify-between gap-3 bg-danger-bg p-3 rounded-xl border border-danger">
                <div className="flex items-center gap-2">
                  <IndianRupee size={18} className="text-danger-text flex-shrink-0" strokeWidth={2}/>
                  <div>
                    <span className="text-xs text-secondary block">{t('admin_members_directory_ui.pendingDuesLabel')}</span>
                    <span className="text-sm font-bold text-danger-text tabular-nums">{AdminMembersFormatCurrency(member.pendingAmount, member.currency, locale)}</span>
                  </div>
                </div>
                <Link
                  href={ADMIN_MEMBERS_DIRECTORY_ROUTES.pendingPaymentsSearch(member.name)}
                  className="min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-danger text-on-danger hover:opacity-90 text-xs font-semibold motion-safe:transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  title={t('admin_members_directory_ui.collectDuesTitle')}
                >
                  {t('admin_members_directory_ui.collectDuesLabel')}
                </Link>
              </div>
            )}
          </div>

          {/* Emergency Contact & Medical */}
          {(member.emergencyContact || member.medicalHistory) && (
            <div className="bg-input rounded-xl border border-border p-4 space-y-3">
              <p className="text-xs font-semibold text-secondary uppercase tracking-wider">{t('admin_members_directory_ui.safetyHealthHeading')}</p>
              {member.emergencyContact && (
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <ShieldAlert size={18} className="text-warning-text flex-shrink-0 mt-0.5" strokeWidth={2}/>
                    <div>
                      <span className="text-xs text-secondary block">{t('admin_members_directory_ui.emergencyContactLabel')}</span>
                      <span className="text-sm font-semibold text-text-primary">{member.emergencyContact.name} ({member.emergencyContact.phone})</span>
                    </div>
                  </div>
                  {member.emergencyContact.phone && (
                    <a
                      href={`tel:${member.emergencyContact.phone.replace(/[^0-9+]/g, '')}`}
                      className="min-h-11 min-w-11 inline-flex items-center justify-center p-1.5 rounded-lg bg-card hover:bg-surface-hover text-secondary hover:text-primary-text motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring shrink-0 mt-0.5"
                      title={t('admin_members_directory_ui.callEmergencyTitle')}
                      aria-label={t('admin_members_directory_ui.callEmergencyAria', { phone: member.emergencyContact.phone })}
                    >
                      <PhoneCall size={18} strokeWidth={2} aria-hidden="true" />
                    </a>
                  )}
                </div>
              )}
              {member.medicalHistory && (
                <div className="flex items-start gap-3">
                  <HeartPulse size={18} className="text-danger-text flex-shrink-0 mt-0.5" strokeWidth={2}/>
                  <div>
                    <span className="text-xs text-secondary block">{t('admin_members_directory_ui.medicalHistoryLabel')}</span>
                    <span className="text-sm text-text-primary">{member.medicalHistory}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Quick Admin Actions */}
          <div className="pt-2 flex flex-wrap gap-2">
            <Link
              href={member.isBlacklisted ? ADMIN_MEMBERS_DIRECTORY_ROUTES.blacklistSearch(member.name) : ADMIN_MEMBERS_DIRECTORY_ROUTES.blacklistAdd(member)}
              className={`flex-1 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${member.isBlacklisted ? 'border-danger bg-danger-bg text-danger-text hover:opacity-90' : 'border-border bg-input text-danger-text hover:bg-danger-bg hover:border-danger'}`}
            >
              <ShieldAlert size={18} strokeWidth={2} aria-hidden="true" />
              <span>{member.isBlacklisted ? t('admin_members_directory_ui.manageBlacklistLabel') : t('admin_members_directory_ui.blacklistMemberLabel')}</span>
            </Link>
          </div>

          {/* Role boundary: renewal/payment/freeze actions belong to Manager workflows per the Admin feature contract. */}
          </>
          ) : null}
        </div>
      </div>
    </>
  );
}
