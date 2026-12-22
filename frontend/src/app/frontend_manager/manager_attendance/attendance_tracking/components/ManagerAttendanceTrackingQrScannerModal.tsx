// RESPONSIBILITY: Renders the Manager Attendance QR Scanner modal with local focus trap, clickable validation, and camera lifecycle.
'use client';
import { useEffect, useRef, useState } from 'react';
import { X, ScanLine } from 'lucide-react';
import { useTranslations } from 'next-intl';

import ManagerAttendanceTrackingQrScannerPanel from '@/app/frontend_manager/manager_attendance/attendance_tracking/components/ManagerAttendanceTrackingQrScannerPanel';
import { MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES } from '@/app/frontend_manager/manager_attendance/attendance_tracking/constants/manager_attendance_tracking.constants';
import { useManagerAttendanceTrackingLocalDialogFocusTrap } from '@/app/frontend_manager/manager_attendance/attendance_tracking/hooks/useManagerAttendanceTrackingLocalDialogFocusTrap';
import { useManagerAttendanceTrackingQrScannerLogic } from '@/app/frontend_manager/manager_attendance/attendance_tracking/hooks/useManagerAttendanceTrackingQrScannerLogic';
import type { ManagerAttendanceTrackingQrScannerModalProps } from '@/app/frontend_manager/manager_attendance/attendance_tracking/types/manager_attendance_tracking_qr_scanner.types';

function ManagerAttendanceTrackingQrScannerBody({ onClose, dataTestId }: { onClose: () => void; dataTestId?: string }) {
  const t = useTranslations('MANAGER_ATTENDANCE_TRACKING');
  const {
    status,
    history,
    currentMember,
    scanValue,
    setScanValue,
    resolveMember,
    handleSimulateScan,
    handleCheckIn,
    resetStatus,
    isCheckingIn,
    demoMode,
  } = useManagerAttendanceTrackingQrScannerLogic();
  const dialogRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const scanInputRef = useRef<HTMLInputElement>(null);
  const [hasCamera, setHasCamera] = useState(false);
  const [validationError, setValidationError] = useState('');

  useManagerAttendanceTrackingLocalDialogFocusTrap({
    dialogRef,
    isOpen: true,
    onClose,
  });

  // EFFECT: Focus the scanner input and support hardware barcode keystrokes while modal is mounted.
  useEffect(() => {
    const focusTimer = window.setTimeout(() => { scanInputRef.current?.focus(); }, 50);
    const handleBarcodeScannerKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (document.activeElement !== scanInputRef.current && e.key.length === 1) {
        scanInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleBarcodeScannerKey);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleBarcodeScannerKey);
    };
  }, []);

  // EFFECT: Start environment camera stream when available and release tracks on unmount.
  useEffect(() => {
    let stream: MediaStream | null = null;
    let active = true;
    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        .then((s) => {
          if (!active) { s.getTracks().forEach((track) => track.stop()); return; }
          stream = s;
          if (videoRef.current) {
            videoRef.current.srcObject = s;
            setHasCamera(true);
          }
        })
        .catch(() => { if (active) setHasCamera(false); });
    }
    return () => {
      active = false;
      if (stream) stream.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const handleScanSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!scanValue.trim()) {
      setValidationError(t('VALIDATION_QR_REQUIRED'));
      scanInputRef.current?.focus();
      return;
    }
    setValidationError('');
    void resolveMember(scanValue);
  };

  return (
    <div
      data-testid={dataTestId}
      className="fixed inset-0 z-30 flex items-center justify-center p-4 sm:p-6 bg-overlay-backdrop backdrop-blur-sm motion-safe:transition-opacity motion-safe:duration-base ease-in-out overflow-y-auto"
    >
      <div
        ref={dialogRef}
        className="my-auto w-full max-w-5xl max-h-dialog-desktop bg-overlay rounded-3xl shadow-dialog overflow-hidden flex flex-col md:flex-row border border-border motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95"
        role="dialog"
        aria-modal="true"
        aria-labelledby="managerattendanceqrscannermodal-dialog-title"
      >
        <div className="flex-1 bg-card relative flex flex-col items-center justify-center p-6 sm:p-8 border-b md:border-b-0 md:border-e border-border min-h-96 overflow-y-auto">
          <button
            data-testid="manager_attendance-manager-qr-scanner-close"
            onClick={onClose}
            aria-label={t('COPY_CLOSE_SCANNER')}
            className="min-h-11 min-w-11 absolute top-4 start-4 sm:top-6 sm:start-6 p-3 bg-input hover:bg-surface-hover text-text-primary border border-border rounded-full motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:duration-base ease-in-out motion-safe:active:scale-95"
            type="button"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>

          <h2 className="mt-10 sm:mt-0 sm:absolute sm:top-8 text-xl font-bold text-text-primary tracking-widest uppercase" id="managerattendanceqrscannermodal-dialog-title">
            {t('COPY_FRONT_DESK_KIOSK')}
          </h2>

          <div className="relative w-64 h-64 sm:w-80 sm:h-80 my-6 sm:mt-16 sm:mb-8 rounded-2xl overflow-hidden bg-input border border-border">
            {hasCamera && (
              <video ref={videoRef} autoPlay playsInline muted aria-label={t('COPY_QR_CAMERA_STREAM')} className="w-full h-full object-cover" />
            )}
            <div className="absolute top-0 start-0 w-8 h-8 border-t-4 border-s-4 border-primary rounded-ss-xl z-10" />
            <div className="absolute top-0 end-0 w-8 h-8 border-t-4 border-e-4 border-primary rounded-se-xl z-10" />
            <div className="absolute bottom-0 start-0 w-8 h-8 border-b-4 border-s-4 border-primary rounded-es-xl z-10" />
            <div className="absolute bottom-0 end-0 w-8 h-8 border-b-4 border-e-4 border-primary rounded-ee-xl z-10" />

            {(status === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.IDLE || status === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.SCANNING) && (
              <div className="absolute top-0 inset-x-0 h-1 bg-primary-subtle motion-safe:animate-qr-scan z-10" />
            )}

            {!hasCamera && (
              <div className="absolute inset-0 flex items-center justify-center opacity-30">
                <ScanLine size={18} strokeWidth={2} className="text-text-secondary" aria-hidden="true" />
              </div>
            )}
          </div>

          <p className="text-text-secondary mb-6 font-medium text-center max-w-xs">{t('COPY_ALIGN_MEMBERAPOSS_QR_CODE_WITHIN_FRAME_SCAN')}</p>

          <form
            data-testid="manager_attendance-managerattendanceqrscannermodal-form-1"
            onSubmit={handleScanSubmit}
            noValidate
            className="w-full max-w-sm mb-4 space-y-2"
          >
            <label htmlFor="manager-qr-value" className="block text-sm font-medium text-text-primary text-center">
              {t('COPY_SCAN_ENTER_MEMBER_QR_VALUE')}
            </label>
            <div className="flex gap-2">
              <input
                data-testid="manager_attendance-manager-qr-scanner-manager-qr-value"
                id="manager-qr-value"
                ref={scanInputRef}
                value={scanValue}
                aria-invalid={Boolean(validationError) || undefined}
                aria-describedby={validationError ? 'manager-qr-value-error' : undefined}
                onChange={(event) => {
                  setScanValue(event.target.value);
                  if (validationError) setValidationError('');
                }}
                className={`min-h-11 min-w-0 flex-1 rounded-xl border ${
                  validationError ? 'border-danger focus-visible:ring-danger' : 'border-border-input focus-visible:ring-focus-ring'
                } bg-input px-4 py-2 text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2`}
                placeholder={t('COPY_MEMBER_ID_SCANNER_PAYLOAD')}
                autoComplete="off"
              />
              <button
                data-testid="manager_attendance-manager-qr-scanner-button-submit"
                type="submit"
                aria-label={t('COPY_SCAN')}
                disabled={status === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.SCANNING}
                className="min-h-11 min-w-20 px-4 py-2 rounded-xl bg-primary text-on-primary text-sm font-bold disabled:opacity-50 motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none"
              >
                {t('COPY_SCAN')}
              </button>
            </div>
            {validationError && (
              <p id="manager-qr-value-error" role="alert" className="text-xs text-danger-text text-center">
                {validationError}
              </p>
            )}
          </form>

          {demoMode && (
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                data-testid="manager_attendance-manager-qr-scanner-button-simulate-scan-1"
                onClick={() => handleSimulateScan(true)}
                disabled={status === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.SCANNING}
                aria-label={t('COPY_SIMULATE_ACTIVE_MEMBER_SCAN')}
                className="min-h-11 px-6 py-3 bg-input border border-border hover:bg-surface-hover text-text-primary text-sm font-bold rounded-xl motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 motion-safe:duration-base ease-in-out motion-safe:active:scale-95"
                type="button"
              >
                {t('COPY_SIMULATE_ACTIVE')}
              </button>
              <button
                data-testid="manager_attendance-manager-qr-scanner-button-simulate-scan-2"
                onClick={() => handleSimulateScan(false)}
                disabled={status === MANAGER_ATTENDANCE_TRACKING_STATUS_VALUES.SCANNING}
                aria-label={t('COPY_SIMULATE_EXPIRED_MEMBER_SCAN')}
                className="min-h-11 px-6 py-3 bg-input border border-border hover:bg-surface-hover text-text-primary text-sm font-bold rounded-xl motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 motion-safe:duration-base ease-in-out motion-safe:active:scale-95"
                type="button"
              >
                {t('COPY_SIMULATE_EXPIRED')}
              </button>
            </div>
          )}
        </div>

        <ManagerAttendanceTrackingQrScannerPanel
          status={status}
          currentMember={currentMember}
          history={history}
          demoMode={demoMode}
          isCheckingIn={isCheckingIn}
          onCheckIn={() => { void handleCheckIn(); }}
          onResetStatus={resetStatus}
        />
      </div>
    </div>
  );
}

export default function ManagerAttendanceTrackingQrScannerModal({
  open,
  onClose,
  dataTestId,
}: ManagerAttendanceTrackingQrScannerModalProps) {
  if (!open) return null;
  return <ManagerAttendanceTrackingQrScannerBody onClose={onClose} dataTestId={dataTestId} />;
}
