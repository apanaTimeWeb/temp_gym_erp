// RESPONSIBILITY: Protects dirty password reset forms against accidental browser unload.
// DATA FLOW: Form isDirty boolean -> beforeunload listener lifecycle.
'use client';

import { useEffect } from 'react';

export function useAuthPasswordResetUnsavedGuard(isDirty: boolean): void {
  // USEEFFECT AUDIT: Register beforeunload only while user has unsaved input.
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
