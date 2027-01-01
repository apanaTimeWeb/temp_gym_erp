"use client";
// DATA FLOW: Session UI events → action hook → Sessions API client → TanStack Query invalidation → Sessions screen.
import { useRef } from 'react';
import { useTranslations } from 'next-intl';

import { useTrainerInfrastructureConfirm } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/hooks/TrainerCoachingSessionsuseTrainerInfrastructureConfirm';

import { useTrainerInfrastructureFeedback } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/hooks/TrainerCoachingSessionsuseTrainerInfrastructureFeedback';

import { useTrainerInfrastructureIdempotencyKey } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/hooks/TrainerCoachingSessionsuseTrainerInfrastructureIdempotencyKey';

import { useTrainerSessionsMutations } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/hooks/useTrainerCoachingSessionsMutations';
import { buildSessionWhatsAppUrl } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/utils/TrainerCoachingSessionsBuildWhatsAppUrl';

import type { TrainerSessionsActionStateSetters } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/types/TrainerCoachingSessionsActionStateTypes';

import type { TrainerSessionsCreateSessionDto } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/types/TrainerCoachingSessionsTypes';

/**
 * @description Coordinates Trainer session mutations, confirmation, idempotency keys, modal state, and backend feedback.
 * @dependencies Trainer Sessions mutation hooks plus approved Trainer confirmation, feedback, and idempotency infrastructure.
 * @edge-case Reuses the same idempotency key during retries and preserves form/modal state when a mutation fails.
 */
export function useTrainerSessionsActions({ setShowScheduleModal, setAttendanceSession, setEditingSession, members = [] }: TrainerSessionsActionStateSetters) {
  const t = useTranslations('TRAINER_SESSIONS');
  const { createSession, createSessionPending, markNoShowSession, markNoShowSessionPending, cancelSession, cancelSessionPending, markAttendance, markAttendancePending, updateSessionPending } = useTrainerSessionsMutations();
  const { confirm } = useTrainerInfrastructureConfirm();
  const { showSuccess, showError } = useTrainerInfrastructureFeedback();
  const actionKeys = useTrainerInfrastructureIdempotencyKey();
  const lastPayloadSignatureRef = useRef<Record<string, string>>({});

  const beginForPayload = (actionId: string, signature: string): string => {
    if (lastPayloadSignatureRef.current[actionId] && lastPayloadSignatureRef.current[actionId] !== signature) actionKeys.clear(actionId);
    lastPayloadSignatureRef.current[actionId] = signature;
    return actionKeys.begin(actionId);
  };

  const handleAttendanceSubmit = async (sessionId: string, attendedMemberIds: string[]) => {
    const actionId = `session-attendance-${sessionId}`;
    const idempotencyKey = beginForPayload(actionId, JSON.stringify([...attendedMemberIds].sort()));
    try {
      const response = await markAttendance({ id: sessionId, memberIds: attendedMemberIds, idempotencyKey });
      actionKeys.clear(actionId);
      delete lastPayloadSignatureRef.current[actionId];
      setAttendanceSession(null);
      showSuccess(response.message, actionId);
    } catch (error) {
      showError(error, 'trainer-sessions-attendance-error');
    }
  };

  const handleCancelSession = async (sessionId: string) => {
    const confirmed = await confirm({ title: t('TEXT_CANCEL_SESSION_TITLE'), message: t('TEXT_CANCEL_SESSION_MESSAGE'), type: 'danger', confirmText: t('TEXT_CANCEL_SESSION'), requireTypedConfirmation: true, confirmationPhrase: t('TEXT_CANCEL_SESSION_CONFIRMATION') });
    if (!confirmed) return;
    const actionId = `session-cancel-${sessionId}`;
    try {
      const response = await cancelSession({ id: sessionId, idempotencyKey: actionKeys.begin(actionId) });
      actionKeys.clear(actionId);
      showSuccess(response.message, actionId);
    } catch (error) {
      showError(error, 'trainer-sessions-cancel-error');
    }
  };

  const handleNoShowSession = async (sessionId: string) => {
    const confirmed = await confirm({ title: t('TEXT_MARK_NO_SHOW_TITLE'), message: t('TEXT_MARK_NO_SHOW_MESSAGE'), type: 'danger', confirmText: t('TEXT_MARK_NO_SHOW'), requireTypedConfirmation: true, confirmationPhrase: t('TEXT_MARK_NO_SHOW_CONFIRMATION') });
    if (!confirmed) return;
    const actionId = `session-no-show-${sessionId}`;
    try {
      const response = await markNoShowSession({ id: sessionId, idempotencyKey: actionKeys.begin(actionId) });
      actionKeys.clear(actionId);
      showSuccess(response.message, actionId);
    } catch (error) {
      showError(error, 'trainer-sessions-noshow-error');
    }
  };

  const handleScheduleSubmit = async (dto: TrainerSessionsCreateSessionDto): Promise<boolean> => {
    const actionId = 'session-schedule-create';
    const idempotencyKey = beginForPayload(actionId, JSON.stringify(dto));
    try {
      const response = await createSession({ dto, idempotencyKey });
      actionKeys.clear(actionId);
      delete lastPayloadSignatureRef.current[actionId];
      setShowScheduleModal(false);

      // WhatsApp handoff for personal training session
      if (dto.type === 'PT' || dto.memberId) {
        const selectedMember = members.find((m) => m.id === dto.memberId);
        const memberName = selectedMember?.name || response.data.member;
        const memberPhone = selectedMember?.phone;
        if (memberName && memberPhone) {
          const msg = `Hi ${memberName}, your Personal Training session has been confirmed for ${dto.date} at ${dto.time} (${dto.duration}). See you at GymSmart!`;
          const whatsappUrl = buildSessionWhatsAppUrl(memberPhone, msg);
          if (whatsappUrl && typeof window !== 'undefined') {
            const popup = window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
            if (popup) {
              try {
                popup.opener = null;
              } catch {
                // ignore restricted environments
              }
            }
          }
        }
      }

      showSuccess(response.message, actionId);
      return true;
    } catch (error) {
      showError(error, 'trainer-sessions-schedule-error');
      return false;
    }
  };

  const handleEditSuccess = (message: string) => {
    setEditingSession(null);
    showSuccess(message, 'trainer-sessions-update-success');
  };

  return {
    handleAttendanceSubmit,
    handleNoShowSession,
    handleCancelSession,
    handleScheduleSubmit,
    handleEditSuccess,
    createSessionPending,
    markNoShowSessionPending,
    cancelSessionPending,
    markAttendancePending,
    updateSessionPending,
  };
}
