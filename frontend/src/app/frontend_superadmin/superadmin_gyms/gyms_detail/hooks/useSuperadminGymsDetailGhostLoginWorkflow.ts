'use client';

import { useRef } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { toast } from '@/lib/toast';

import { gymsApi } from '@/app/frontend_superadmin/superadmin_gyms/gyms_detail/api/superadmin_gyms_detail.api';
import { SUPERADMIN_GYMS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_gyms/gyms_detail/api/superadmin_gyms_detail.query_keys';
import { SUPERADMIN_GYMS_DETAIL_ROUTES as SUPERADMIN_GYMS_MANAGEMENT_ROUTES } from '@/app/frontend_superadmin/superadmin_gyms/gyms_detail/config/superadmin_gyms_detail.url_config';
import { useSuperadminGymsDetailGymGhostLoginStore } from '@/app/frontend_superadmin/superadmin_gyms/gyms_detail/state/useSuperadminGymsDetailGymGhostLoginStore';
import {
  createSuperadminGymsDetailFormApiError,
  resolveSuperadminGymsDetailFeedback,
} from '@/app/frontend_superadmin/superadmin_gyms/gyms_detail/utils/SuperadminGymsDetailFeedback';

type GhostLoginGym = { id: string; name: string; plan: string; adminEmail: string };
type GhostLoginIntent = { gymId: string; impersonateKey: string; cookieKey: string };

/** The single authoritative two-step Ghost Login workflow for every Gym entry point. */
export function useSuperadminGymsDetailGhostLoginWorkflow() {
  const t = useTranslations('superadmin_gyms');
  const queryClient = useQueryClient();
  const startGhostLoginState = useSuperadminGymsDetailGymGhostLoginStore((state) => state.startGhostLogin);
  const keysByGym = useRef(new Map<string, { impersonateKey: string; cookieKey: string }>());
  const mutation = useMutation({
    mutationFn: async ({ gymId, impersonateKey, cookieKey }: GhostLoginIntent) => {
      const response = await gymsApi.impersonateTenant(gymId, impersonateKey);
      if (!response.success || !response.data?.token) {
        throw createSuperadminGymsDetailFormApiError(
          response.success ? { message: undefined } : response,
          t('ui.action_failed_retry'),
        );
      }
      const cookieResponse = await gymsApi.setGhostLoginCookie(response.data.token, cookieKey);
      if (!cookieResponse.success) {
        throw createSuperadminGymsDetailFormApiError(cookieResponse, t('ui.action_failed_retry'));
      }
      return { gymId, response };
    },
    onSuccess: async ({ gymId, response }) => {
      keysByGym.current.delete(gymId);
      startGhostLoginState(gymId);
      await queryClient.invalidateQueries({ queryKey: SUPERADMIN_GYMS_QUERY_KEYS.all });
      toast.success(response.message.trim() || t('ui.opening_admin_2d3f7a1b'), {
        id: 'superadmin-gym-ghost-login-success',
      });
      window.location.href = SUPERADMIN_GYMS_MANAGEMENT_ROUTES.ADMIN_DASHBOARD;
    },
    onError: (error: unknown) =>
      toast.error(resolveSuperadminGymsDetailFeedback(error, t('errors.unexpected')), {
        id: 'superadmin-gym-ghost-login-error',
      }),
  });
  const startGhostLogin = (gym: GhostLoginGym) => {
    if (mutation.isPending) return;
    // Business identity stays on the server-issued cookie; only transient UI state is kept in memory.
    startGhostLoginState(gym.id);
    const keys = keysByGym.current.get(gym.id) ?? {
      impersonateKey: crypto.randomUUID(),
      cookieKey: crypto.randomUUID(),
    };
    keysByGym.current.set(gym.id, keys);
    mutation.mutate({ gymId: gym.id, ...keys });
  };
  return { startGhostLogin, isStartingGhostLogin: mutation.isPending, activeGymId: mutation.variables?.gymId ?? null };
}
