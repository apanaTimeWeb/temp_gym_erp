// RESPONSIBILITY: Renders the static Login security footer copy with subtle padlock icon without containing business behavior.
'use client';

import { Lock } from 'lucide-react';

import type { AuthLoginFormFooterProps } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/types/AuthLoginCredentialsAndDemoAccessLoginTypes';



/**
 * Renders the static Login security footer message beneath the credential form column.
 * @description Presentation-only footer with subtle lock glyph matching the obsidian split canvas.
 * @dependencies AuthLoginFormFooterProps, Lucide Lock icon, and the active Login translation.
 */
export default function AuthLoginFormFooter({ label }: AuthLoginFormFooterProps) {
  return (
    <p className="flex items-center gap-2 pt-2 text-xs text-secondary dark:text-slate-400">
      <Lock size={13} strokeWidth={1.9} aria-hidden="true" className="shrink-0 opacity-75" />
      <span>{label}</span>
    </p>
  );
}
