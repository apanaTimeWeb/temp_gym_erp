// RESPONSIBILITY: Renders ManagerMembersDirectoryMemberProfile's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { Edit, MessageCircle, Mail } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_members/members_directory/constants/ManagerMembersDirectoryLocalEnvConfig';

import ManagerMembersDirectoryProfileAttendance from '@/app/frontend_manager/manager_members/members_directory/components/ManagerMembersDirectoryProfileAttendance';
import ManagerMembersDirectoryProfileDiet from '@/app/frontend_manager/manager_members/members_directory/components/ManagerMembersDirectoryProfileDiet';
import ManagerMembersDirectoryProfileOverview from '@/app/frontend_manager/manager_members/members_directory/components/ManagerMembersDirectoryProfileOverview';
import ManagerMembersDirectoryProfilePayments from '@/app/frontend_manager/manager_members/members_directory/components/ManagerMembersDirectoryProfilePayments';
import ManagerMembersDirectoryProfileWorkout from '@/app/frontend_manager/manager_members/members_directory/components/ManagerMembersDirectoryProfileWorkout';
import { PROFILE_TABS } from '@/app/frontend_manager/manager_members/members_directory/constants/manager_members_directory_profile.constants';
import { MEMBERS_STATUS_COLORS, MEMBERS_CYCLE_LABELS } from '@/app/frontend_manager/manager_members/members_directory/constants/manager_members_directory_ui.constants';
import { useManagerMembersDirectoryLogic } from '@/app/frontend_manager/manager_members/members_directory/hooks/useManagerMembersDirectoryLogic';
import { ManagerMembersDirectoryFormatCurrency, ManagerMembersDirectoryDisplayValue, ManagerMembersDirectoryFormatDate, ManagerMembersDirectoryMaskSensitiveData } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryFormatters';
import type { MemberProfileTab } from '@/app/frontend_manager/manager_members/members_directory/types/manager_members_directory.types';


/** @description Renders the ManagerMembersDirectoryMemberProfile component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (13 documented module/import dependencies).. @edge-case Preserves modal lifecycle. */
export default function ManagerMembersDirectoryMemberProfile() {
  const t = useTranslations('MANAGER_MEMBERS_DIRECTORY');
  const locale = useLocale();

  const { selectedMember, closeMemberProfile, profileTab, setProfileTab, openEdit, openMsg, setShowRenewModal } = useManagerMembersDirectoryLogic();


  if (!selectedMember) return null;

  const statusStyle = MEMBERS_STATUS_COLORS[selectedMember.status] || { bg: 'bg-input', text: 'text-text-secondary' };

  return (
    <div className="min-h-full">
      <div className="p-4 sm:p-6 space-y-5">
        <button className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 text-sm text-text-secondary hover:text-primary-text flex items-center gap-1.5 motion-safe:transition-colors motion-safe:transition-transform motion-safe:duration-base ease-in-out motion-safe:active:scale-95 cursor-pointer" data-testid="manager_members-member-profile-button-close"
          onClick={closeMemberProfile}
          type="button">{t("COPY_BACK_MEMBERS")}</button>

        {/* Profile Card */}
        <div className="relative overflow-hidden bg-card rounded-2xl shadow-card border border-border p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl flex items-center justify-center text-2xl sm:text-3xl font-bold text-primary-text bg-primary-subtle border border-border shrink-0">
                {(selectedMember.name || '?').charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <h2 className="text-xl font-bold text-text-primary break-words">{ManagerMembersDirectoryDisplayValue(selectedMember.name)}</h2>
                <p className="text-text-secondary text-sm break-words">{ManagerMembersDirectoryMaskSensitiveData(selectedMember.email, 'email')} · {ManagerMembersDirectoryMaskSensitiveData(selectedMember.phone, 'phone')}</p>
                <div className="flex gap-2 mt-2 flex-wrap">
                  <span data-testid="manager_members-manager-members-member-profile-status" className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusStyle.bg} ${statusStyle.text}`}>
                    {t(({ ACTIVE: 'COPY_ACTIVE', PENDING: 'COPY_PENDING', EXPIRED: 'COPY_EXPIRED', FROZEN: 'COPY_FROZEN', SUSPENDED: 'COPY_SUSPENDED', BANNED: 'COPY_BANNED' } as Record<string, string>)[selectedMember.status] || 'COPY_STATUS')}
                  </span>
                  <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-info text-on-info" data-testid="manager_members-managermembersmemberprofile-status-badge-1">
                    {selectedMember.plan?.name || ''}
                  </span>
                  <span data-testid="manager_members-member-profile-status" className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-bg text-purple-text">
                    {MEMBERS_CYCLE_LABELS[selectedMember.billingCycle] ? t(MEMBERS_CYCLE_LABELS[selectedMember.billingCycle]!) : selectedMember.billingCycle}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex gap-2 flex-wrap">
              <button className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border border-border rounded-xl hover:bg-primary-subtle text-primary-text motion-safe:transition-colors motion-safe:transition-transform motion-safe:duration-base motion-safe:active:scale-95 ease-in-out cursor-pointer" data-testid="manager_members-member-profile-button-edit"
                onClick={() => openEdit(selectedMember)}
                type="button">
                <Edit size={18} strokeWidth={2} aria-hidden="true"/>{t("COPY_EDIT_1")}</button>
              <button className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border border-border rounded-xl hover:bg-primary-subtle text-primary-text motion-safe:transition-colors motion-safe:transition-transform motion-safe:duration-base motion-safe:active:scale-95 bg-primary-subtle ease-in-out cursor-pointer" data-testid="manager_members-member-profile-button-action"
                onClick={() => setShowRenewModal(true)}
                type="button">{t("COPY_RENEW_PLAN_1")}</button>
              <button className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 flex items-center gap-2 px-4 py-2.5 text-sm font-semibold bg-success hover:opacity-90 text-on-success rounded-xl motion-safe:transition-[opacity,transform] motion-safe:duration-base motion-safe:active:scale-95 ease-in-out cursor-pointer" data-testid="manager_members-member-profile-main-button-message"
                onClick={() => openMsg(selectedMember, 'whatsapp')}
                type="button">
                <MessageCircle size={18} strokeWidth={2} aria-hidden="true"/>{t("COPY_WHATSAPP_2")}</button>
              <button className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 flex items-center gap-2 px-4 py-2.5 text-sm font-semibold bg-info text-on-info rounded-xl motion-safe:transition-colors motion-safe:transition-transform hover:bg-primary-hover motion-safe:duration-base motion-safe:active:scale-95 ease-in-out cursor-pointer" data-testid="manager_members-member-profile-main-button-email"
                onClick={() => openMsg(selectedMember, 'email')}
                type="button">
                <Mail size={18} strokeWidth={2} aria-hidden="true"/>{t("COPY_EMAIL_2")}</button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[
              { label: t("COPY_MEMBER_ID"), value: selectedMember.id },
              { label: t("COPY_BRANCH"), value: selectedMember.branch },
              { label: t("COPY_GENDER_1"), value: selectedMember.gender },
              { label: t("COPY_AADHAAR_CARD"), value: ManagerMembersDirectoryMaskSensitiveData(selectedMember.aadhaar, 'identifier') },
              { label: t("COPY_JOIN_DATE_2"), value: ManagerMembersDirectoryFormatDate(selectedMember.joinDate, locale) },
              { label: t("COPY_EXPIRY_DATE_2"), value: ManagerMembersDirectoryFormatDate(selectedMember.expiryDate, locale) },
              { label: t("COPY_ADDRESS_2"), value: selectedMember.address || t('COPY_N') },
              { label: t("COPY_TOTAL_PAID_2"), value: ManagerMembersDirectoryFormatCurrency(selectedMember.paidAmount, ManagerEnvConfig.currencyCode, locale) },
              { label: t("COPY_PENDING"), value: ManagerMembersDirectoryFormatCurrency(selectedMember.pendingAmount, ManagerEnvConfig.currencyCode, locale) },
            ].map((f) => (
              <div key={`member-summary-stat-${f.label.replace(/\s+/g, '-')}`} className="bg-input rounded-lg p-3">
                <p className="text-xs text-text-secondary mb-0.5">{f.label}</p>
                <p className="text-sm font-semibold text-text-primary">{f.value}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Sub Tabs */}
        <div className="relative bg-card rounded-2xl shadow-card border border-border overflow-hidden">
          <div className="flex overflow-x-auto scrollbar-none border-b border-border" role="tablist" aria-label={t("COPY_PROFILE_SECTIONS")}>
            {PROFILE_TABS.map(({ id: tabId, label }, mapIndex) => (
              <button className={`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 px-5 py-3.5 text-sm font-medium motion-safe:transition-colors motion-safe:transition-transform motion-safe:duration-base border-b-2 ease-in-out motion-safe:active:scale-95 cursor-pointer whitespace-nowrap ${profileTab === tabId
                    ? 'text-primary-text bg-primary-subtle border-primary'
                    : 'border-transparent text-text-secondary hover:text-primary-text'
                  }`} data-testid={`manager_members-members-managermemberprofile-button-senary-${mapIndex}`}
                key={tabId}
                id={`member-profile-tab-${tabId}`} role="tab" aria-selected={profileTab === tabId} aria-controls={`member-profile-panel-${tabId}`} tabIndex={profileTab === tabId ? 0 : -1}
                onKeyDown={(event) => { const current = PROFILE_TABS.findIndex((tab) => tab.id === tabId); let next = current; if (event.key === "ArrowRight") next = (current + 1) % PROFILE_TABS.length; else if (event.key === "ArrowLeft") next = (current - 1 + PROFILE_TABS.length) % PROFILE_TABS.length; else if (event.key === "Home") next = 0; else if (event.key === "End") next = PROFILE_TABS.length - 1; else return; event.preventDefault(); const nextTab = PROFILE_TABS[next]; if (nextTab) { setProfileTab(nextTab.id as MemberProfileTab); document.getElementById(`member-profile-tab-${nextTab.id}`)?.focus(); } }}
                onClick={() => { setProfileTab(tabId as MemberProfileTab); }}
                type="button">
                {t(label)}
              </button>
            ))}
          </div>

          <div className="p-5">
            {PROFILE_TABS.map(({ id }) => (
              <div key={id} role="tabpanel" id={`member-profile-panel-${id}`} aria-labelledby={`member-profile-tab-${id}`} tabIndex={0} hidden={profileTab !== id}>
                {profileTab === id && id === 'overview' && <ManagerMembersDirectoryProfileOverview />}
                {profileTab === id && id === 'attendance' && <ManagerMembersDirectoryProfileAttendance />}
                {profileTab === id && id === 'payments' && <ManagerMembersDirectoryProfilePayments />}
                {profileTab === id && id === 'workout' && <ManagerMembersDirectoryProfileWorkout />}
                {profileTab === id && id === 'diet' && <ManagerMembersDirectoryProfileDiet />}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
