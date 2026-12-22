'use client';

import { Mail } from 'lucide-react';
import { useTranslations } from 'next-intl';

export function SuperadminCommunicationMessagingCenterEmptyState() {
  const t = useTranslations('superadmin_communication_messaging');

  return (
    <tr>
      <td colSpan={5} className="px-6 py-16 text-center">
        <div className="mx-auto flex max-w-sm flex-col items-center justify-center gap-2 text-text-secondary">
          <Mail size={18} strokeWidth={2} aria-hidden="true" className="text-text-secondary" />
          <p className="text-sm">{t('ui.no_messages_match_the_current_search_and_filters_041135b')}</p>
        </div>
      </td>
    </tr>
  );
}
