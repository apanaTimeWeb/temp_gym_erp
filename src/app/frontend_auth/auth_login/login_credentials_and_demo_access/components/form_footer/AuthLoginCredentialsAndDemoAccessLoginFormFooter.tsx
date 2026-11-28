// RESPONSIBILITY: Renders the static Login security footer copy with subtle padlock icon without containing business behavior.
'use client';

import { Lock } from 'lucide-react';

import type { AuthLoginFormFooterProps } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/types/AuthLoginCredentialsAndDemoAccessLoginTypes';



/**
 * Renders the static Login security footer message beneath the credential form column.
 * @description Presentation-only footer with subtle lock glyph matching the obsidian split canvas.
 */
export default function AuthLoginFormFooter({ label }: AuthLoginFormFooterProps) {
  return (
    <p className="mt-7 flex items-center gap-2.5 text-[13px] text-secondary dark:text-[#a8b0bf]">
      <Lock size={17} strokeWidth={1.65} aria-hidden="true" className="shrink-0 opacity-85" />
      <span>{label}</span>
    </p>
  );
}
