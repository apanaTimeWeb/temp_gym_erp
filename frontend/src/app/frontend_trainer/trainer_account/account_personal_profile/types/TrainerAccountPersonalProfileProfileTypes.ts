import type { ReactNode } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { z } from 'zod';

import { TRAINER_PROFILE_TAB_IDS } from '@/app/frontend_trainer/trainer_account/account_personal_profile/utils/TrainerAccountPersonalProfileProfileConstants';
import { TrainerProfileFormSchema } from '@/app/frontend_trainer/trainer_account/account_personal_profile/schemas/TrainerAccountPersonalProfileProfileSchema';

// RESPONSIBILITY: TypeScript types for the Trainer Profile module.

export interface TrainerProfileQueryScope {
  readonly tenantId?: string | null;
  readonly branchId?: string | null;
  readonly userId?: string | null;
}

export interface TrainerProfileData {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  specialization: string[]; // Trainers can have multiple specializations (stored as JSON array in DB)
  joinedAt: string;
  avatarInitial: string;
  certifications?: string[];
  specialties?: string[];
  emergencyContact?: {
    name: string;
    phone: string;
    relation: string;
  };
  bio?: string;
  experienceYears?: number;
  profilePhotoUrl?: string;
  languagesSpoken?: string[];
  bankDetails?: {
    bankName?: string;
    accountNumber?: string;
    ifscCode?: string;
    accountHolderName?: string;
    upiId?: string;
  };
  bankName?: string;
  accountNumber?: string;
  ifscCode?: string;
  accountHolderName?: string;
  upiId?: string;
}

export type TrainerProfileUpdatePayload = TrainerProfileFormValues;

export type TrainerProfileTab = (typeof TRAINER_PROFILE_TAB_IDS)[number];

export type TrainerProfileFormValues = z.infer<typeof TrainerProfileFormSchema>;

export interface TrainerProfileCoachingSectionProps {
  profileForm: UseFormReturn<TrainerProfileFormValues>;
  watchedSpecs: string[];
  watchedBio: string;
}

export interface TrainerProfilePayoutSectionProps {
  profileForm: UseFormReturn<TrainerProfileFormValues>;
  hasPayoutReady: boolean;
}

export interface TrainerProfileSidebarSnapshotProps {
  user: Pick<TrainerProfileData, 'email'> & Partial<TrainerProfileData>;
  watchedSpecs: string[];
  hasBasicInfo: boolean;
  hasSpecs: boolean;
  hasBio: boolean;
  hasPayoutReady: boolean;
  completedSteps: number;
  completionPct: number;
}

export interface TrainerAccountPersonalProfileSectionErrorBoundaryProps {
  children: ReactNode;
  sectionName: string;
  route: string;
}

export interface TrainerAccountPersonalProfileSectionErrorBoundaryState {
  hasError: boolean;
}
