// RESPONSIBILITY: Protects dirty profile settings form against accidental browser unload.
'use client';

import { useEffect } from 'react';

export function useMemberProfileUnsavedGuard(isDirty: boolean): void {
  // USEEFFECT AUDIT: Register beforeunload only while user has unsaved edits.
  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent): void => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);
}
