// RESPONSIBILITY: Defines the canonical 8-state mock scenario catalog for offline trainer personal profile verification (Rule 19 §20, Gate 9).
// FLOW: Unit tests & standalone harness -> TRAINER_PERSONAL_PROFILE_MOCK_SCENARIOS -> deterministic envelope verification.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  TRAINER_PERSONAL_PROFILE_DEFAULTS,
  TRAINER_PERSONAL_PROFILE_ERROR_CODES,
} from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-constants/trainer-account-personal-profile.constants';

import type { TrainerAccountPersonalProfileResponseDto } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-dto/trainer-account-personal-profile-response.dto';
import type { ApiResponse } from '@/core/types/api-response.types';

const SAMPLE_REQUEST_ID = '550e8400-e29b-41d4-a716-446655440000';

/** Representative populated trainer personal profile fixture with masked payout values. */
export const SAMPLE_TRAINER_PROFILE_DTO: TrainerAccountPersonalProfileResponseDto = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Michael Trainer',
  email: 'trainer@example.com',
  phone: '+919876543210',
  role: UserRole.TRAINER,
  specialization: ['Strength & Conditioning'],
  joinedAt: '2024-01-15',
  avatarInitial: 'MT',
  certifications: ['ACE Certified Personal Trainer'],
  specialties: ['Strength & Conditioning'],
  bio: 'Strength and sustainable fitness coach.',
  experienceYears: 6,
  languagesSpoken: ['English', 'Hindi'],
  bankDetails: {
    bankName: 'HDFC Bank',
    accountNumber: '**********7890',
    ifscCode: 'HDFC0001234',
    accountHolderName: 'Michael Trainer',
    upiId: 'mi***@oksbi',
  },
  bankName: 'HDFC Bank',
  accountNumber: '**********7890',
  ifscCode: 'HDFC0001234',
  accountHolderName: 'Michael Trainer',
  upiId: 'mi***@oksbi',
};

/** All 8 canonical Gate 9 mock scenarios matching ApiResponse<T> strictly (Rule 28). */
export const TRAINER_PERSONAL_PROFILE_MOCK_SCENARIOS: Readonly<
  Record<
    | 'ACTIVE'
    | 'EMPTY'
    | 'UNAUTHORIZED'
    | 'FORBIDDEN'
    | 'NOT_FOUND'
    | 'VALIDATION_ERROR'
    | 'SERVER_500'
    | 'TIMEOUT',
    ApiResponse<TrainerAccountPersonalProfileResponseDto | null>
  >
> = {
  ACTIVE: {
    success: true,
    message: TRAINER_PERSONAL_PROFILE_DEFAULTS.LOADED_MESSAGE,
    data: SAMPLE_TRAINER_PROFILE_DTO,
    requestId: SAMPLE_REQUEST_ID,
    statusCode: HttpStatus.OK,
  },
  EMPTY: {
    success: true,
    message: TRAINER_PERSONAL_PROFILE_DEFAULTS.LOADED_MESSAGE,
    data: {
      id: '11111111-1111-4111-8111-111111111111',
      name: 'New Trainer',
      email: 'new.trainer@example.com',
      phone: '',
      role: UserRole.TRAINER,
      specialization: [],
      joinedAt: '2026-01-01',
      avatarInitial: 'NT',
    },
    requestId: SAMPLE_REQUEST_ID,
    statusCode: HttpStatus.OK,
  },
  UNAUTHORIZED: {
    success: false,
    message: 'Authentication is required to access your trainer profile.',
    data: null,
    error: ERROR_CATEGORIES.UNAUTHORIZED,
    errorCode: TRAINER_PERSONAL_PROFILE_ERROR_CODES.UNAUTHENTICATED,
    statusCode: HttpStatus.UNAUTHORIZED,
    requestId: SAMPLE_REQUEST_ID,
  },
  FORBIDDEN: {
    success: false,
    message: 'Verified tenant gym scope is required.',
    data: null,
    error: ERROR_CATEGORIES.FORBIDDEN,
    errorCode: CORE_ERROR_CODES.TENANT_CONTEXT_MISSING,
    statusCode: HttpStatus.FORBIDDEN,
    requestId: SAMPLE_REQUEST_ID,
  },
  NOT_FOUND: {
    success: false,
    message: 'Trainer profile not found for the authenticated account.',
    data: null,
    error: ERROR_CATEGORIES.NOT_FOUND,
    errorCode: TRAINER_PERSONAL_PROFILE_ERROR_CODES.NOT_FOUND,
    statusCode: HttpStatus.NOT_FOUND,
    requestId: SAMPLE_REQUEST_ID,
  },
  VALIDATION_ERROR: {
    success: false,
    message: 'Validation failed. Please check the highlighted fields.',
    data: null,
    error: ERROR_CATEGORIES.VALIDATION_ERROR,
    errorCode: CORE_ERROR_CODES.VALIDATION_DTO_FAILED,
    statusCode: HttpStatus.BAD_REQUEST,
    requestId: SAMPLE_REQUEST_ID,
    validationErrors: [{ field: 'phone', message: 'phone must contain digits, spaces, hyphens, or a leading +' }],
  },
  SERVER_500: {
    success: false,
    message: 'Unable to save trainer profile changes right now.',
    data: null,
    error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
    errorCode: TRAINER_PERSONAL_PROFILE_ERROR_CODES.PERSISTENCE_FAILED,
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    requestId: SAMPLE_REQUEST_ID,
  },
  TIMEOUT: {
    success: false,
    message: 'Downstream request timed out.',
    data: null,
    error: ERROR_CATEGORIES.TIMEOUT,
    errorCode: CORE_ERROR_CODES.SYSTEM_INTERNAL_ERROR,
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    requestId: SAMPLE_REQUEST_ID,
  },
};
