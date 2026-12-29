// RESPONSIBILITY: Feature-owned trainer account security posture fixture for isolated dev/MSW testing.
export const TRAINER_ACCOUNT_SECURITY_MOCK_POSTURE = {
  id: '22222222-2222-4222-8222-222222222222',
  email: 'trainer@example.com',
  mfaEnabled: false,
  accountActive: true,
  activeSessionCount: 2,
  passwordLastUpdatedAt: '2026-12-28T10:00:00.000Z',
};

/** @deprecated Legacy fixture retained for backwards-compatible isolated test imports. */
export const TRAINER_ACCOUNT_SECURITY_MOCK_TRAINER_ACCOUNT_SECURITY = {
  id: 'trainer-001',
  name: 'Michael Trainer',
  email: 'trainer@example.com',
  phone: '+91 98765 43210',
  role: 'TRAINER',
  specialization: ['Strength Training', 'Weight Loss'],
  joinedAt: '2024-01-15',
  avatarInitial: 'M',
  certifications: ['ACE Certified Personal Trainer'],
  specialties: ['Strength Training', 'Weight Loss'],
  bio: 'Personal trainer focused on strength and sustainable fitness.',
  experienceYears: 6,
  languagesSpoken: ['English', 'Hindi'],
};
