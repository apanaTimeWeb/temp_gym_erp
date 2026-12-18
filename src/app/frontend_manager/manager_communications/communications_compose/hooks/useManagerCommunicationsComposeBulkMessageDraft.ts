// DATA FLOW: Modal inputs/default message → useManagerCommunicationsCampaignsBulkMessageDraft → owning bulk-message modal UI.
'use client';

import { useState } from 'react';

const INITIAL_BULK_SUBJECT = 'Message from GymSmart';

/**
 * @description Owns bulk-message draft lifecycle so modal components remain presentation-only.
 * @dependencies React state only; business content is supplied by the owning module.
 * @edge-case Reinitializes recipient tracking and the message draft synchronously when opened or when defaultMessage changes.
 */
export function useManagerCommunicationsCampaignsBulkMessageDraft(open: boolean, defaultMessage: string) {
  const draftKey = open ? `open:${defaultMessage}` : 'closed';
  const [prevDraftKey, setPrevDraftKey] = useState(draftKey);
  const [message, setMessage] = useState(defaultMessage);
  const [subject, setSubject] = useState(INITIAL_BULK_SUBJECT);
  const [openedRecipientKeys, setOpenedRecipientKeys] = useState<Set<string>>(new Set());

  if (draftKey !== prevDraftKey) {
    setPrevDraftKey(draftKey);
    if (open) {
      setOpenedRecipientKeys(new Set());
      setMessage(defaultMessage);
    }
  }

  return {
    message,
    setMessage,
    subject,
    setSubject,
    openedRecipientKeys,
    setOpenedRecipientKeys,
    initialSubject: INITIAL_BULK_SUBJECT,
  };
}
