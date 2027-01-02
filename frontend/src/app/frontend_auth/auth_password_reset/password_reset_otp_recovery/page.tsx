import type { Metadata } from 'next';

import AuthPasswordResetMain from '@/app/frontend_auth/auth_password_reset/password_reset_otp_recovery/components/AuthPasswordResetMain';

export const metadata: Metadata = {
  title: 'Reset Password | GymSmart 360 ERP',
  description: 'Recover access to your GymSmart workspace with a 6-digit verification code.',
};

export default function AuthPasswordResetOtpRecoveryPage() {
  return <AuthPasswordResetMain />;
}
