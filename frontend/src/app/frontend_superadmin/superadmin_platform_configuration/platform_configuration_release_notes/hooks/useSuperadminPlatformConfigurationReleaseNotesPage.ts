'use client';
// DATA FLOW: API -> useSuperadminPlatformConfigurationReleaseNotesPage -> SuperadminPlatformConfigurationReleaseNotesMain
// RESPONSIBILITY: Owns actor/tenant-scoped release-note TanStack Query state, localized RHF validation, unsaved-draft exit guard, confirmation dialogs, and idempotent publish/delete lifecycle. No JSX.

import { useMemo, useRef, useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { toast } from '@/lib/toast';

import { useConfirm } from '@/components/ui/Feedback/ConfirmProvider';
import { usePermissions } from '@/lib/usePermissions';

import {
  createReleaseNote,
  deleteReleaseNote,
  fetchReleaseNotes,
} from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/api/superadmin_platform_configuration_release_notes.api';
import { SUPERADMIN_PLATFORM_CONFIGURATION_RELEASE_NOTES_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/api/superadmin_platform_configuration_release_notes.query_keys';
import { useSuperadminPlatformConfigurationReleaseNotesUnsavedGuard } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/hooks/useSuperadminPlatformConfigurationReleaseNotesUnsavedGuard';
import { createSuperadminPlatformConfigurationFeaturesReleaseNoteSchema } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/schemas/superadmin_platform_configuration_release_notes_ui.schemas';
import {
  applySuperadminPlatformConfigurationReleaseNotesFormApiErrors,
  createSuperadminPlatformConfigurationReleaseNotesFormApiError,
  sanitizeSuperadminPlatformConfigurationReleaseNotesMessage,
} from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/utils/SuperadminPlatformConfigurationReleaseNotesFormApiErrors';

import type { ReleaseNote } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/types/superadmin_platform_configuration_release_notes.types';
import type { ReleaseNoteFormValues } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/types/superadmin_platform_configuration_release_notes_ui.types';

/** Isolated release-note lifecycle: scoped GET release notes + idempotent POST/DELETE mutations. */
export function useSuperadminPlatformConfigurationReleaseNotesPage() {
  const t = useTranslations('superadmin_platform_configuration_release_notes');
  const { user } = usePermissions();
  const scope = useMemo(
    () => ({ tenantId: user?.tenantId ?? null, userId: user?.id ?? null, role: user?.role ?? null }),
    [user?.tenantId, user?.id, user?.role],
  );
  const { confirm } = useConfirm();
  const queryClient = useQueryClient();
  const [deletingNoteId, setDeletingNoteId] = useState<string | null>(null);
  const publishRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const deleteKeys = useRef(new Map<string, string>());
  const schema = useMemo(() => createSuperadminPlatformConfigurationFeaturesReleaseNoteSchema({
    versionRequired: t('validation.versionRequired'),
    titleRequired: t('validation.titleRequired'),
    contentRequired: t('validation.contentRequired'),
  }), [t]);
  const form = useForm<ReleaseNoteFormValues>({ resolver: zodResolver(schema) });
  useSuperadminPlatformConfigurationReleaseNotesUnsavedGuard(form.formState.isDirty);
  const key = SUPERADMIN_PLATFORM_CONFIGURATION_RELEASE_NOTES_QUERY_KEYS.scopedNotes(scope);
  const scopeKey = SUPERADMIN_PLATFORM_CONFIGURATION_RELEASE_NOTES_QUERY_KEYS.scopedAll(scope);

  const query = useQuery({
    queryKey: key,
    queryFn: async () => {
      const result = await fetchReleaseNotes();
      if (!result.success) {
        throw new Error(sanitizeSuperadminPlatformConfigurationReleaseNotesMessage(result.message, result.statusCode, t('ui.feature_data_could_not_be_loaded_2c1bc05')));
      }
      return result.data.notes;
    },
  });

  const createMutation = useMutation({
    mutationFn: async (input: { data: ReleaseNoteFormValues; idempotencyKey: string }) => {
      const response = await createReleaseNote({ ...input.data, isPublished: true }, input.idempotencyKey);
      if (!response.success) {
        throw createSuperadminPlatformConfigurationReleaseNotesFormApiError(response, t('ui.action_failed_retry'));
      }
      return response;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: scopeKey });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (input: { id: string; idempotencyKey: string }) => {
      const response = await deleteReleaseNote(input.id, input.idempotencyKey);
      if (!response.success) {
        throw createSuperadminPlatformConfigurationReleaseNotesFormApiError(response, t('ui.action_failed_retry'));
      }
      return response;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: scopeKey });
    },
  });

  const publishNote = async (data: ReleaseNoteFormValues) => {
    if (createMutation.isPending) return;
    const allowed = await confirm({
      title: t('ui.confirm_publish_release_note_title'),
      message: t('ui.confirm_publish_release_note_message'),
      type: 'warning',
      confirmText: t('ui.publish_action'),
      cancelText: t('ui.cancel_action'),
    }).catch(() => false);
    if (!allowed) return;
    const fingerprint = JSON.stringify(data);
    if (publishRef.current?.fingerprint !== fingerprint) {
      publishRef.current = { fingerprint, key: crypto.randomUUID() };
    }
    const intent = publishRef.current;
    try {
      const response = await createMutation.mutateAsync({ data, idempotencyKey: intent.key });
      publishRef.current = null;
      form.reset();
      toast.success(response.message || t('state.success'), { id: 'release-note-created' });
    } catch (error: unknown) {
      applySuperadminPlatformConfigurationReleaseNotesFormApiErrors(error, form.setError, ['version', 'title', 'content'], t('ui.action_failed_retry'));
      toast.error(t('ui.action_failed_retry'), { id: 'release-note-create-failed' });
    }
  };

  const deleteNote = async (note: ReleaseNote) => {
    if (deleteMutation.isPending || deletingNoteId) return;
    const allowed = await confirm({
      title: t('ui.confirm_delete_release_note_title'),
      message: t('ui.confirm_delete_release_note_message', { title: note.title }),
      type: 'danger',
      confirmText: t('ui.delete_action'),
      cancelText: t('ui.cancel_action'),
    }).catch(() => false);
    if (!allowed) return;
    const idempotencyKey = deleteKeys.current.get(note.id) ?? crypto.randomUUID();
    deleteKeys.current.set(note.id, idempotencyKey);
    setDeletingNoteId(note.id);
    try {
      const response = await deleteMutation.mutateAsync({ id: note.id, idempotencyKey });
      deleteKeys.current.delete(note.id);
      toast.success(response.message || t('ui.release_note_deleted'), { id: `release-note-deleted-${note.id}` });
    } catch {
      toast.error(t('ui.action_failed_retry'), { id: `release-note-delete-failed-${note.id}` });
    } finally {
      setDeletingNoteId(null);
    }
  };

  return { t, form, query, isPublishing: createMutation.isPending, deletingNoteId, publishNote, deleteNote };
}
