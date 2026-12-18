"use client";
// RESPONSIBILITY: Hydrates blacklist modal draft from URL prefill parameters once per unique member intent.
// DATA FLOW: URL searchParams -> useAdminBlacklistUrlPrefill -> store draft & modal open state.

import { useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { EMPTY_BLACKLIST_FORM } from '@/app/frontend_admin/admin_members/members_blacklist_management/constants/AdminMembersBlacklistManagementConstants';
import type { BlacklistFormValues } from '@/app/frontend_admin/admin_members/members_blacklist_management/types/AdminMembersBlacklistManagementTypes';

export function useAdminBlacklistUrlPrefill(
  setForm: (form: BlacklistFormValues) => void,
  setShowModal: (open: boolean) => void,
) {
  const searchParams = useSearchParams();
  const prefillRef = useRef<string | null>(null);
  const actionParam = searchParams.get('action');
  const prefillMemberId = searchParams.get('memberId') || '';
  const prefillMemberName = searchParams.get('memberName') || '';
  const prefillMemberPhone = searchParams.get('memberPhone') || '';
  const prefillMemberEmail = searchParams.get('memberEmail') || '';

  useEffect(() => {
    if (actionParam !== 'add') return;
    const key = `${prefillMemberId}::${prefillMemberName}`;
    if (prefillRef.current === key) return;
    prefillRef.current = key;
    setForm({
      ...EMPTY_BLACKLIST_FORM,
      memberId: prefillMemberId,
      memberName: prefillMemberName,
      memberPhone: prefillMemberPhone.replace(/\D/g, '').slice(-10),
      memberEmail: prefillMemberEmail,
    });
    setShowModal(true);
  }, [actionParam, prefillMemberEmail, prefillMemberId, prefillMemberName, prefillMemberPhone, setForm, setShowModal]);
}
