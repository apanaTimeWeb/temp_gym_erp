// RESPONSIBILITY: Pure sub-module-local RAG markdown mapper for GET /api/v1/trainer/profile?format=rag with strict PII masking (Rules 35, 117).
// FLOW: @RagResponse(mapTrainerProfileToRagMarkdown) -> ResponseInterceptor -> text/markdown; charset=utf-8.

import type { TrainerAccountPersonalProfileResponseDto } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-dto/trainer-account-personal-profile-response.dto';

function maskEmailLocal(email: string): string {
  const normalized = email.trim().toLowerCase();
  const atIndex = normalized.indexOf('@');
  if (atIndex <= 0) {
    return '***';
  }
  return `${normalized[0]}***${normalized.slice(atIndex)}`;
}

function maskPhoneLocal(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length <= 2) {
    return '***';
  }
  return `***${digits.slice(-2)}`;
}

/**
 * Serializes trainer personal profile into token-optimized markdown with zero external helpers (Rule 117).
 * Masks email, phone, and emergency contact phone; bank account and UPI remain masked or omitted.
 */
export function mapTrainerProfileToRagMarkdown(
  profile: TrainerAccountPersonalProfileResponseDto,
): string {
  const specs =
    profile.specialization.length > 0 ? profile.specialization.join(', ') : 'None specified';
  const certs =
    profile.certifications && profile.certifications.length > 0
      ? profile.certifications.join(', ')
      : 'None listed';
  const langs =
    profile.languagesSpoken && profile.languagesSpoken.length > 0
      ? profile.languagesSpoken.join(', ')
      : 'Not specified';
  const payoutStatus =
    profile.upiId || (profile.bankName && profile.accountNumber && profile.ifscCode)
      ? 'Configured (masked)'
      : 'Pending setup';

  const lines = [
    '# Trainer Personal Profile',
    `- Name: ${profile.name}`,
    `- Role: ${profile.role}`,
    `- Email: ${maskEmailLocal(profile.email)}`,
    `- Phone: ${maskPhoneLocal(profile.phone)}`,
    `- Joined: ${profile.joinedAt}`,
    `- Experience Years: ${profile.experienceYears ?? 'Not specified'}`,
    `- Specializations: ${specs}`,
    `- Certifications: ${certs}`,
    `- Languages: ${langs}`,
    `- Bio: ${profile.bio ?? 'Not provided'}`,
    `- Payout Setup: ${payoutStatus}`,
  ];
  return lines.join('\n');
}
