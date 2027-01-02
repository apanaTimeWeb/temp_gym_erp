import { redirect } from 'next/navigation';

/** Domain root redirect preserving existing /frontend_auth/auth_password_reset links. */
export default function AuthPasswordResetDomainIndex() {
  redirect('/frontend_auth/auth_password_reset/password_reset_otp_recovery');
}
