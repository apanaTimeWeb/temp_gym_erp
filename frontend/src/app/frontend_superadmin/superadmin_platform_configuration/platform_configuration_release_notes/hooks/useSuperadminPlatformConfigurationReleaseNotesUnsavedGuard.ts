'use client';
// RESPONSIBILITY: Protects unsaved release-note compose drafts against accidental browser unload.
import { useEffect } from 'react';

/** Registers a beforeunload prompt only while the release-note form has unsaved edits. */
export function useSuperadminPlatformConfigurationReleaseNotesUnsavedGuard(isDirty: boolean): void {
  // EFFECT INTENT: Warn users before closing or refreshing the tab with an unsaved release-note draft.
  useEffect(() => {
    if (!isDirty || typeof window === 'undefined') return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);
}
