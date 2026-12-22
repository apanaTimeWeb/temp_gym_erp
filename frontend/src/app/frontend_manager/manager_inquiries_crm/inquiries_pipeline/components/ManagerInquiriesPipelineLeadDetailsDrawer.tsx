// RESPONSIBILITY: Renders the Lead Profile / Details slide-over drawer for an inquiry; mutation and state remain in module-owned hooks.
'use client';
import { useRef } from 'react';
import { useRouter } from 'next/navigation';
import { X, Phone, Mail, MessageCircle, Calendar, UserCheck, UserPlus, Edit2, Tag, Clock, PhoneCall } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { useManagerInfrastructureDialogFocusTrap } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureDialogFocusTrap';
import { MANAGER_INQUIRIES_PIPELINE_ROUTES } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/config/manager_inquiries_pipeline.url_config';
import { useManagerInquiriesPipelineUiStore } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/state/useManagerInquiriesPipelineUiStore';
import { useManagerInquiriesPipelineLogic } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/hooks/useManagerInquiriesPipelineLogic';
import { ManagerInquiriesPipelineDisplayValue, ManagerInquiriesPipelineFormatDate, ManagerInquiriesPipelineMaskSensitiveData } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/utils/ManagerInquiriesPipelineFormatters';
import { INQUIRIES_STATUS_LABEL_KEYS } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/constants/manager_inquiries_pipeline_shared.constants';

export default function ManagerInquiriesPipelineLeadDetailsDrawer() {
  const t = useTranslations('MANAGER_INQUIRIES_PIPELINE');
  const locale = useLocale();
  const router = useRouter();
  const selectedLead = useManagerInquiriesPipelineUiStore((state) => state.selectedLead);
  const setSelectedLead = useManagerInquiriesPipelineUiStore((state) => state.setSelectedLead);
  const setConvertLead = useManagerInquiriesPipelineUiStore((state) => state.setConvertLead);
  const { openEdit, openMsg } = useManagerInquiriesPipelineLogic();

  const drawerRef = useRef<HTMLDivElement>(null);
  useManagerInfrastructureDialogFocusTrap({
    dialogRef: drawerRef,
    isOpen: Boolean(selectedLead),
    onClose: () => setSelectedLead(null),
  });

  if (!selectedLead) return null;

  const closeDrawer = () => setSelectedLead(null);

  const handleFullEnrollment = () => {
    closeDrawer();
    const params = new URLSearchParams();
    params.set('action', 'add_member');
    if (selectedLead.name) params.set('name', selectedLead.name);
    if (selectedLead.phone) params.set('phone', (selectedLead.phone || '').replace(/[\s-]/g, ''));
    if (selectedLead.email) params.set('email', selectedLead.email);
    if (selectedLead.notes) params.set('notes', selectedLead.notes);
    if (selectedLead.interest) params.set('plan', selectedLead.interest);
    router.push(`${MANAGER_INQUIRIES_PIPELINE_ROUTES.UI.MEMBERS_DIRECTORY}?${params.toString()}`);
  };

  const statusLabel = INQUIRIES_STATUS_LABEL_KEYS[selectedLead.status as keyof typeof INQUIRIES_STATUS_LABEL_KEYS]
    ? t(INQUIRIES_STATUS_LABEL_KEYS[selectedLead.status as keyof typeof INQUIRIES_STATUS_LABEL_KEYS])
    : selectedLead.status;

  return (
    <div
      className="fixed inset-0 z-30 flex justify-end bg-overlay-backdrop motion-safe:transition-opacity motion-safe:duration-base"
      role="presentation"
      onClick={closeDrawer}
    >
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="manager-inquiries-lead-details-title"
        data-testid="manager_inquiries-lead-details-drawer"
        className="w-full max-w-lg bg-card border-s border-border h-full shadow-dialog flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 p-6 border-b border-border bg-overlay flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-14 h-14 rounded-full flex items-center justify-center font-bold text-xl bg-primary-subtle text-primary-text shrink-0 ring-2 ring-primary">
              {selectedLead.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h2 id="manager-inquiries-lead-details-title" className="text-xl font-bold text-text-primary truncate">
                {ManagerInquiriesPipelineDisplayValue(selectedLead.name)}
              </h2>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-subtle text-primary-text border border-border">
                  {statusLabel}
                </span>
                {selectedLead.source && (
                  <span className="inline-flex items-center gap-1 text-xs text-text-secondary bg-input px-2 py-0.5 rounded border border-border">
                    <Tag size={18} strokeWidth={2} aria-hidden="true" />
                    {selectedLead.source}
                  </span>
                )}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            data-testid="manager_inquiries-lead-details-button-close"
            aria-label={t('COPY_CLOSE')}
            className="min-h-11 min-w-11 inline-flex items-center justify-center p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        {/* Content Body */}
        <div className="min-h-0 flex-1 overflow-y-auto custom-scrollbar p-6 space-y-6">
          {/* Quick Contact Info */}
          <div className="bg-input rounded-xl p-4 border border-border space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary">{t('COPY_CONTACT_INFO')}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="flex items-center justify-between text-text-primary">
                <div className="flex items-center gap-2">
                  <Phone size={18} strokeWidth={2} className="text-primary-text shrink-0" aria-hidden="true" />
                  <span className="font-mono">{ManagerInquiriesPipelineMaskSensitiveData(selectedLead.phone, 'phone')}</span>
                </div>
                {selectedLead.phone && (
                  <a
                    href={`tel:${selectedLead.phone.replace(/[^0-9+]/g, '')}`}
                    className="min-h-11 min-w-11 inline-flex items-center justify-center p-2 rounded text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                    title={t('COPY_CALL_LEAD')}
                    aria-label={t('COPY_CALL_PHONE_LABEL', { phone: ManagerInquiriesPipelineMaskSensitiveData(selectedLead.phone, 'phone') })}
                  >
                    <PhoneCall size={18} strokeWidth={2} aria-hidden="true" />
                  </a>
                )}
              </div>
              <div className="flex items-center gap-2 text-text-primary">
                <Mail size={18} strokeWidth={2} className="text-info-text shrink-0" aria-hidden="true" />
                <span className="truncate">{selectedLead.email ? ManagerInquiriesPipelineMaskSensitiveData(selectedLead.email, 'email') : t('COPY_NO_EMAIL')}</span>
              </div>
              <div className="flex items-center gap-2 text-text-primary sm:col-span-2">
                <Calendar size={18} strokeWidth={2} className="text-warning-text shrink-0" aria-hidden="true" />
                <span>{t('COPY_NEXT_FOLLOW_UP')} <strong>{selectedLead.followUpDate ? ManagerInquiriesPipelineFormatDate(selectedLead.followUpDate, locale) : t('COPY_NOT_SCHEDULED')}</strong></span>
              </div>
              <div className="flex items-center gap-2 text-text-secondary sm:col-span-2 text-xs">
                <Clock size={18} strokeWidth={2} className="text-text-secondary shrink-0" aria-hidden="true" />
                <span>{t('COPY_INQUIRY_CREATED')} {ManagerInquiriesPipelineFormatDate(selectedLead.createdAt, locale)}</span>
              </div>
            </div>
          </div>

          {/* Interest & Notes */}
          <div className="space-y-4">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary mb-2">{t('COPY_PROGRAM_INTEREST')}</h3>
              <p className="text-sm font-medium text-text-primary bg-input p-3 rounded-lg border border-border">
                {selectedLead.interest || t('COPY_GENERAL_FITNESS')}
              </p>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary mb-2">{t('COPY_COUNSELOR_NOTES')}</h3>
              <div className="text-sm text-text-primary bg-input p-3 rounded-lg border border-border whitespace-pre-wrap min-h-20">
                {selectedLead.notes || t('COPY_NO_REMARKS')}
              </div>
            </div>
          </div>

          {/* Follow-up Timeline */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary mb-3">{t('COPY_INTERACTION_HISTORY')}</h3>
            {selectedLead.followUpLogs && selectedLead.followUpLogs.length > 0 ? (
              <div className="relative ps-6 border-s-2 border-primary space-y-4">
                {selectedLead.followUpLogs.map((log, idx) => (
                  <div key={`${log.date}-${idx}`} className="relative">
                    <div className="text-xs font-semibold text-text-secondary">{ManagerInquiriesPipelineFormatDate(log.date, locale)}</div>
                    <p className="text-sm text-text-primary mt-0.5">{log.note}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-text-secondary italic bg-input p-3 rounded-lg border border-border">
                {t('COPY_NO_INTERACTIONS')}
              </p>
            )}
          </div>
        </div>

        {/* Drawer Footer Actions */}
        <div className="shrink-0 p-4 border-t border-border bg-overlay flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {selectedLead.phone && (
              <a
                href={`tel:${selectedLead.phone.replace(/[^0-9+]/g, '')}`}
                title={t('COPY_CALL_LEAD')}
                aria-label={t('COPY_CALL_PHONE_LABEL', { phone: ManagerInquiriesPipelineMaskSensitiveData(selectedLead.phone, 'phone') })}
                className="min-h-11 min-w-11 inline-flex items-center justify-center p-2.5 rounded-lg bg-input text-text-primary hover:bg-surface-hover motion-safe:active:scale-95 motion-safe:transition-colors motion-safe:duration-base border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <PhoneCall size={18} strokeWidth={2} aria-hidden="true" />
              </a>
            )}
            <button
              type="button"
              onClick={() => openMsg(selectedLead, 'whatsapp')}
              title={t('COPY_WHATSAPP')}
              aria-label={t('TEXT_WHATSAPP_INQUIRY', { value: selectedLead.name })}
              className="min-h-11 min-w-11 inline-flex items-center justify-center p-2.5 rounded-lg bg-success text-on-success hover:opacity-90 motion-safe:active:scale-95 motion-safe:transition-[opacity,transform] motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              <MessageCircle size={18} strokeWidth={2} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => openMsg(selectedLead, 'email')}
              title={t('COPY_EMAIL_1')}
              aria-label={t('TEXT_EMAIL_INQUIRY', { value: selectedLead.name })}
              className="min-h-11 min-w-11 inline-flex items-center justify-center p-2.5 rounded-lg bg-info text-on-info hover:opacity-90 motion-safe:active:scale-95 motion-safe:transition-[opacity,transform] motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              <Mail size={18} strokeWidth={2} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => { closeDrawer(); openEdit(selectedLead); }}
              title={t('COPY_EDIT')}
              aria-label={t('TEXT_EDIT_INQUIRY', { value: selectedLead.name })}
              className="min-h-11 min-w-11 inline-flex items-center justify-center p-2.5 rounded-lg bg-input text-text-primary hover:bg-surface-hover motion-safe:active:scale-95 motion-safe:transition-colors motion-safe:duration-base border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              <Edit2 size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleFullEnrollment}
              data-testid="manager_inquiries-lead-details-button-full-enroll"
              title={t('COPY_FULL_ENROLLMENT_TITLE')}
              className="min-h-11 flex items-center gap-1.5 px-3 py-2 rounded-lg bg-input hover:bg-surface-hover border border-border text-text-primary text-sm font-semibold motion-safe:active:scale-95 motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              <UserPlus size={18} strokeWidth={2} aria-hidden="true" />
              <span>{t('COPY_FULL_ENROLLMENT')}</span>
            </button>
            <button
              type="button"
              onClick={() => { closeDrawer(); setConvertLead(selectedLead); }}
              data-testid="manager_inquiries-lead-details-button-convert"
              className="min-h-11 flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary hover:bg-primary-hover text-sm font-semibold motion-safe:active:scale-95 motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              <UserCheck size={18} strokeWidth={2} aria-hidden="true" />
              {t('COPY_CONVERT_MEMBER_2')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
