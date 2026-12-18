// DATA FLOW: Modal inputs/default message → useManagerInquiriesPipelineBulkMessageDraft → owning bulk-message modal UI.
'use client';

import { useState } from 'react';

/**
 * @description Owns inquiry bulk-message draft lifecycle inside the inquiries feature boundary.
 * @dependencies React state only; no sibling business module dependencies.
 * @edge-case Reinitializes recipient tracking and message draft during render whenever the modal opens with a new default message.
 */
export function useManagerInquiriesPipelineBulkMessageDraft(open: boolean, defaultMessage: string) {
  const [message, setMessage] = useState(defaultMessage);
  const [subject, setSubject] = useState('Message from GymSmart');
  const [openedRecipientKeys, setOpenedRecipientKeys] = useState<Set<string>>(new Set());
  const [prevSync, setPrevSync] = useState({ open, defaultMessage });
  const initialSubject = 'Message from GymSmart';

  if (prevSync.open !== open || prevSync.defaultMessage !== defaultMessage) {
    setPrevSync({ open, defaultMessage });
    if (open) {
      setOpenedRecipientKeys(new Set());
      setMessage(defaultMessage);
    }
  }

  return { message, setMessage, subject, setSubject, openedRecipientKeys, setOpenedRecipientKeys, initialSubject };
}
