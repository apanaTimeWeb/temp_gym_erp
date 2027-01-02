// RESPONSIBILITY: Scoped TanStack Query v5 hooks for Member Profile read & idempotent self-service update.
'use client';

import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { getVerifiedSessionUser } from '@/lib/api';

import {
  fetchMemberProfile,
  updateMemberProfile,
} from '@/app/frontend_member/member_profile/profile_settings/api/member_profile_settings.api';
import { MEMBER_PROFILE_SETTINGS_QUERY_KEYS } from '@/app/frontend_member/member_profile/profile_settings/api/member_profile_settings.query_keys';
import { createMemberProfileIdempotencyKey } from '@/app/frontend_member/member_profile/profile_settings/utils/member_profile_settings.utils';

import type { MemberProfileFormValues } from '@/app/frontend_member/member_profile/profile_settings/schemas/member_profile_settings.schemas';
import type { MemberProfileQueryTenantScope } from '@/app/frontend_member/member_profile/profile_settings/types/member_profile_settings.types';

export interface ProfileFeedback {
  readonly kind: 'success' | 'error';
  readonly text: string;
}

export function useMemberProfileQueries() {
  const t = useTranslations('MEMBER_PROFILE_SETTINGS');
  const queryClient = useQueryClient();
  const [session, setSession] = useState<{ scope: MemberProfileQueryTenantScope; resolved: boolean }>({
    scope: {},
    resolved: false,
  });
  const [feedback, setFeedback] = useState<ProfileFeedback | null>(null);
  const saveKeyRef = useRef<string | null>(null);

  // USEEFFECT AUDIT: Resolve verified session once on mount so query cache is always scoped.
  useEffect(() => {
    const controller = new AbortController();
    void getVerifiedSessionUser(controller.signal).then((user) => {
      if (controller.signal.aborted) return;
      setSession({
        scope: user ? { tenantId: user.tenantId, branchId: user.branchId, userId: user.id } : {},
        resolved: true,
      });
    });
    return () => controller.abort();
  }, []);

  const query = useQuery({
    queryKey: MEMBER_PROFILE_SETTINGS_QUERY_KEYS.detail(session.scope),
    enabled: session.resolved,
    queryFn: async () => {
      const res = await fetchMemberProfile();
      if (!res.success) {
        throw new Error(res.errorCode === 'NETWORK_ERROR' ? 'NETWORK' : 'LOAD_FAILED');
      }
      return res.data;
    },
    staleTime: 30_000,
    gcTime: 5 * 60_000,
  });

  const updateMutation = useMutation({
    mutationFn: async (values: MemberProfileFormValues) => {
      if (!saveKeyRef.current) {
        saveKeyRef.current = createMemberProfileIdempotencyKey();
      }
      const res = await updateMemberProfile(values, saveKeyRef.current);
      if (!res.success) {
        throw new Error(res.errorCode === 'NETWORK_ERROR' ? 'NETWORK' : 'SAVE_FAILED');
      }
      return res.data;
    },
    onSuccess: (updated) => {
      saveKeyRef.current = null;
      queryClient.setQueryData(MEMBER_PROFILE_SETTINGS_QUERY_KEYS.detail(session.scope), updated);
      setFeedback({ kind: 'success', text: t('MESSAGES.SAVED') });
    },
    onError: (err) => {
      const code = err instanceof Error ? err.message : '';
      setFeedback({
        kind: 'error',
        text: t(code === 'NETWORK' ? 'ERRORS.NETWORK' : 'ERRORS.SAVE_FAILED'),
      });
    },
  });

  const loadErrorText = query.error
    ? t(
        query.error instanceof Error && query.error.message === 'NETWORK'
          ? 'ERRORS.NETWORK'
          : 'ERRORS.LOAD_FAILED',
      )
    : '';

  return {
    profile: query.data ?? null,
    isLoading: !session.resolved || query.isPending,
    loadErrorText,
    retryLoad: () => void query.refetch(),
    feedback,
    isSaving: updateMutation.isPending,
    saveProfile: async (values: MemberProfileFormValues): Promise<boolean> => {
      if (updateMutation.isPending) return false;
      setFeedback(null);
      try {
        await updateMutation.mutateAsync(values);
        return true;
      } catch {
        return false;
      }
    },
  };
}
