// RESPONSIBILITY: Renders ManagerStaffDirectoryStaffProfileModal's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { useRef } from 'react';
import { X, Edit2, Phone, Mail, Calendar, MapPin, IndianRupee, Hash, PhoneCall, MessageCircle } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';

import ManagerTooltip from '@/components/ui/manager_tooltip/ManagerTooltip';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';
import { useManagerInfrastructureDialogFocusTrap } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureDialogFocusTrap';

import { useManagerStaffDirectoryContext } from '@/app/frontend_manager/manager_staff_hr/staff_directory/hooks/useManagerStaffDirectoryUIState';
import { ManagerStaffPayrollAndAttendanceDisplayValue, ManagerStaffPayrollAndAttendanceFormatCurrency, ManagerStaffPayrollAndAttendanceFormatDate, ManagerStaffPayrollAndAttendanceMaskSensitiveData } from '@/app/frontend_manager/manager_staff_hr/staff_directory/utils/ManagerStaffDirectoryFormatters';


/** @description Renders the ManagerStaffDirectoryStaffProfileModal component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (4 documented module/import dependencies).. @edge-case Preserves modal lifecycle. */
export default function ManagerStaffDirectoryStaffProfileModal() {
  const t = useTranslations('MANAGER_STAFF_PAYROLL_AND_ATTENDANCE');
  const locale = useLocale();
  const dialogRef = useRef<HTMLDivElement>(null);

  const { viewProfileData, setViewProfileData, openEdit } = useManagerStaffDirectoryContext();
  useManagerInfrastructureDialogFocusTrap({ dialogRef, isOpen: Boolean(viewProfileData), onClose: () => setViewProfileData(null) });

  if (!viewProfileData) return null;
  const s = viewProfileData;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop overflow-y-auto">
      <div ref={dialogRef} tabIndex={-1} className="my-auto rounded-2xl shadow-dialog w-full max-w-lg max-h-dialog-desktop flex flex-col overflow-hidden bg-overlay border-2 border-border" role="dialog" aria-modal="true" aria-labelledby="managerhrstaffprofilemodal-dialog-title">
        <div className="relative h-24 bg-primary text-on-primary shrink-0">
          <button
            className="min-h-11 min-w-11 inline-flex items-center justify-center absolute top-4 end-4 p-2 rounded-full bg-overlay-backdrop text-on-primary cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
            data-testid="manager_hr-manager-hr-staff-profile-modal-button-action"
            type="button"
            aria-label={t('COPY_CLOSE_STAFF_FORM')}
            onClick={() => setViewProfileData(null)}
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="px-8 pb-8 relative min-h-0 flex-1 overflow-y-auto custom-scrollbar">
          <div className="flex justify-between items-end -mt-10 mb-6">
            <div className="w-24 h-24 rounded-2xl flex items-center justify-center font-bold text-4xl bg-overlay border-4 border-card text-text-primary shadow-card">
              {(s.name || '?').charAt(0).toUpperCase()}
            </div>
            <button
              className="min-h-11 flex items-center gap-2 px-4 py-2 bg-primary-subtle text-primary-text font-semibold rounded-xl cursor-pointer motion-safe:transition-colors mb-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
              data-testid="manager_hr-manager-hr-staff-profile-modal-button-edit"
              onClick={() => { setViewProfileData(null); openEdit(s); }}
              type="button"
            >
              <Edit2 size={18} strokeWidth={2} aria-hidden="true" />{t('COPY_EDIT_PROFILE')}</button>
          </div>

          <div className="mb-6">
            <h3 className="text-2xl font-bold text-text-primary" id="managerhrstaffprofilemodal-dialog-title">{s.name}</h3>
            <p className="text-sm font-medium text-primary-text mt-1 px-3 py-1 bg-primary-subtle inline-block rounded-md">{s.role}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <Phone size={18} strokeWidth={2} aria-hidden="true" className="text-text-secondary mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs text-text-secondary mb-0.5">{t('COPY_PHONE_1')}</p>
                  <p className="text-sm font-semibold text-text-primary truncate">{ManagerStaffPayrollAndAttendanceMaskSensitiveData(s.phone, 'phone')}</p>
                </div>
              </div>
              {s.phone && (
                <div className="flex items-center gap-1.5 shrink-0 mt-0.5">
                  <a
                    href={`tel:${s.phone.replace(/[^0-9+]/g, '')}`}
                    className="min-h-11 min-w-11 inline-flex items-center justify-center p-1.5 rounded-lg bg-surface hover:bg-surface-hover text-text-secondary hover:text-text-primary motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                    title={t('TEXT_CALL_STAFF_CTA')}
                    aria-label={t('TEXT_CALL_STAFF_ARIA', { name: s.name })}
                  >
                    <PhoneCall size={18} strokeWidth={2} aria-hidden="true" />
                  </a>
                  <a
                    href={`https://wa.me/${s.phone.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-11 min-w-11 inline-flex items-center justify-center p-1.5 rounded-lg bg-success-bg text-success-text motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                    title={t('TEXT_WHATSAPP_STAFF_CTA')}
                    aria-label={t('TEXT_WHATSAPP_STAFF_ARIA', { name: s.name })}
                  >
                    <MessageCircle size={18} strokeWidth={2} aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>

            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <Mail size={18} strokeWidth={2} aria-hidden="true" className="text-text-secondary mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs text-text-secondary mb-0.5">{t('COPY_EMAIL')}</p>
                  <ManagerTooltip content={ManagerStaffPayrollAndAttendanceMaskSensitiveData(s.email, 'email')}><p className="text-sm font-semibold text-text-primary truncate max-w-32">{ManagerStaffPayrollAndAttendanceMaskSensitiveData(s.email, 'email')}</p></ManagerTooltip>
                </div>
              </div>
              {s.email && (
                <a
                  href={`mailto:${s.email}`}
                  className="min-h-11 min-w-11 inline-flex items-center justify-center p-1.5 rounded-lg bg-surface hover:bg-surface-hover text-text-secondary hover:text-text-primary motion-safe:transition-colors shrink-0 mt-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  title={t('TEXT_EMAIL_STAFF_CTA')}
                  aria-label={t('TEXT_EMAIL_STAFF_ARIA', { name: s.name })}
                >
                  <Mail size={18} strokeWidth={2} aria-hidden="true" />
                </a>
              )}
            </div>

            <div className="flex items-start gap-3">
              <Calendar size={18} strokeWidth={2} aria-hidden="true" className="text-text-secondary mt-0.5" data-testid="manager_hr-managerhrstaffprofilemodal-interactive" />
              <div>
                <p className="text-xs text-text-secondary mb-0.5">{t('COPY_JOIN_DATE_3')}</p>
                <p className="text-sm font-semibold text-text-primary">{ManagerStaffPayrollAndAttendanceDisplayValue(s.joinDate ? ManagerStaffPayrollAndAttendanceFormatDate(s.joinDate, locale) : null)}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <IndianRupee size={18} strokeWidth={2} aria-hidden="true" className="text-text-secondary mt-0.5" />
              <div>
                <p className="text-xs text-text-secondary mb-0.5">{t('COPY_MONTHLY_SALARY')}</p>
                <p className="text-sm font-bold tabular-nums text-success-text">{ManagerStaffPayrollAndAttendanceFormatCurrency(s.salary || 0, ManagerEnvConfig.currencyCode, locale)}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <IndianRupee size={18} strokeWidth={2} aria-hidden="true" className="text-danger-text mt-0.5" />
              <div>
                <p className="text-xs text-text-secondary mb-0.5">{t('COPY_ADVANCE_BALANCE_1')}</p>
                <p className="text-sm font-bold tabular-nums text-danger-text">{ManagerStaffPayrollAndAttendanceFormatCurrency(s.advanceSalary || 0, ManagerEnvConfig.currencyCode, locale)}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <IndianRupee size={18} strokeWidth={2} aria-hidden="true" className="text-warning-text mt-0.5" />
              <div>
                <p className="text-xs text-text-secondary mb-0.5">{t('COPY_CURRENT_DUE')}</p>
                <p className="text-sm font-bold tabular-nums text-warning-text">{ManagerStaffPayrollAndAttendanceFormatCurrency(s.currentDue || 0, ManagerEnvConfig.currencyCode, locale)}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Hash size={18} strokeWidth={2} aria-hidden="true" className="text-text-secondary mt-0.5" />
              <div>
                <p className="text-xs text-text-secondary mb-0.5">{t('COPY_AADHAAR_NO')}</p>
                <p className="text-sm font-semibold text-text-primary">{ManagerStaffPayrollAndAttendanceMaskSensitiveData(s.aadhaar, 'identifier')}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="w-5 h-5 flex items-center justify-center font-bold text-xs text-text-secondary mt-0.5 border border-border rounded-sm">{t('COPY_UPI_2')}</span>
              <div>
                <p className="text-xs text-text-secondary mb-0.5">{t('COPY_UPI_ID')}</p>
                <p className="text-sm font-semibold text-text-primary">{ManagerStaffPayrollAndAttendanceMaskSensitiveData(s.upiId, 'identifier')}</p>
              </div>
            </div>

            <div className="flex items-start gap-3 sm:col-span-2">
              <MapPin size={18} strokeWidth={2} aria-hidden="true" className="text-text-secondary mt-0.5" />
              <div>
                <p className="text-xs text-text-secondary mb-0.5">{t('COPY_ADDRESS')}</p>
                <p className="text-sm font-semibold text-text-primary whitespace-pre-line">{ManagerStaffPayrollAndAttendanceDisplayValue(s.address)}</p>
              </div>
            </div>

            {(s.emergencyContactName || s.emergencyContactPhone || s.emergencyContact) && (
              <div className="sm:col-span-2 p-3 rounded-xl bg-input border border-border flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-text-secondary mb-1">{t('TEXT_EMERGENCY_CONTACT_TITLE')}</p>
                  <p className="text-sm font-semibold text-text-primary">
                    {s.emergencyContactName || s.emergencyContact?.name || t('TEXT_CONTACT_FALLBACK')}:{' '}
                    <span className="font-mono text-text-secondary">
                      {ManagerStaffPayrollAndAttendanceMaskSensitiveData(s.emergencyContactPhone || s.emergencyContact?.phone, 'phone')}
                    </span>
                    {s.emergencyContact?.relation && <span className="text-xs text-text-secondary ms-1">({s.emergencyContact.relation})</span>}
                  </p>
                </div>
                {(s.emergencyContactPhone || s.emergencyContact?.phone) && (
                  <a
                    href={`tel:${(s.emergencyContactPhone || s.emergencyContact?.phone || '').replace(/[^0-9+]/g, '')}`}
                    className="min-h-11 min-w-11 inline-flex items-center justify-center p-1.5 rounded-lg bg-surface hover:bg-surface-hover text-text-secondary hover:text-text-primary motion-safe:transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                    title={t('TEXT_CALL_EMERGENCY_CONTACT_CTA')}
                    aria-label={t('TEXT_CALL_EMERGENCY_CONTACT_ARIA', { name: s.name })}
                  >
                    <PhoneCall size={18} strokeWidth={2} aria-hidden="true" />
                  </a>
                )}
              </div>
            )}

            {(s.bankAccountNumber || s.panNumber || s.bankName) && (
              <div className="sm:col-span-2 p-3 rounded-xl bg-input border border-border space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-wider text-text-secondary mb-1">{t('TEXT_BANK_TAX_INFO_TITLE')}</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {s.bankName && <div><span className="text-text-secondary">{t('TEXT_BANK_PREFIX')} </span><span className="font-semibold text-text-primary">{s.bankName}</span></div>}
                  {s.bankAccountNumber && <div><span className="text-text-secondary">{t('TEXT_ACCOUNT_PREFIX')} </span><span className="font-mono font-semibold text-text-primary">{ManagerStaffPayrollAndAttendanceMaskSensitiveData(s.bankAccountNumber, 'identifier')}</span></div>}
                  {s.ifscCode && <div><span className="text-text-secondary">{t('TEXT_IFSC_PREFIX')} </span><span className="font-mono font-semibold text-text-primary">{s.ifscCode}</span></div>}
                  {s.panNumber && <div><span className="text-text-secondary">{t('TEXT_PAN_PREFIX')} </span><span className="font-mono font-semibold text-text-primary">{ManagerStaffPayrollAndAttendanceMaskSensitiveData(s.panNumber, 'identifier')}</span></div>}
                </div>
              </div>
            )}

            {s.certifications && s.certifications.length > 0 && (
              <div className="sm:col-span-2">
                <p className="text-xs font-bold uppercase tracking-wider text-text-secondary mb-1.5">{t('TEXT_CERTIFICATIONS_TITLE')}</p>
                <div className="flex flex-wrap gap-1.5">
                  {s.certifications.map((cert) => (
                    <span key={cert} className="px-2 py-0.5 rounded-md text-xs font-medium bg-primary-subtle text-primary-text border border-border">
                      {cert}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="mt-8 pt-6 border-t border-border flex justify-between items-center">
             <div>
               <p className="text-xs text-text-secondary mb-1">{t('COPY_STATUS_1')}</p>
               <div className="flex items-center gap-2">
                 <div aria-hidden="true" className={`w-2.5 h-2.5 rounded-full ${s.isActive ? 'bg-success' : 'bg-danger'}`} data-testid="manager_hr-managerhrstaffprofilemodal-status-badge-1"></div>
                 <span className={`text-sm font-bold ${s.isActive ? 'text-success-text' : 'text-danger-text'}`}>{s.isActive ? t('COPY_ACTIVE_STAFF') : t('COPY_SUSPENDED')}</span>
               </div>
             </div>
             <div>
               <p className="text-xs text-text-secondary mb-1">{t('COPY_GENDER_2')}</p>
               <p className="text-sm font-semibold text-text-primary capitalize">{ManagerStaffPayrollAndAttendanceDisplayValue(s.gender?.toLowerCase())}</p>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export const ManagerStaffPayrollAndAttendanceStaffProfileModal = ManagerStaffDirectoryStaffProfileModal;

