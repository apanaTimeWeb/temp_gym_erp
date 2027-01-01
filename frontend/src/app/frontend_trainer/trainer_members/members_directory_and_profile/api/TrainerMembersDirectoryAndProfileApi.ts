// RESPONSIBILITY: Provides all network access required by the Members module using strictly 1:1 module-owned endpoints.
import { StatusCodes } from 'http-status-codes';
import { apiFetch } from '@/lib/api';
import { TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_API } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/config/trainer_members_directory_and_profile.url_config';
import {
  TrainerMembersMemberDetailResponseSchema,
  TrainerMembersMemberListResponseSchema,
  TrainerMembersMemberStatsResponseSchema,
} from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/schemas/TrainerMembersDirectoryAndProfileDomainSchemas';
import {
  TrainerMembersBroadcastSendResponseSchema,
  TrainerMembersBroadcastSummaryResponseSchema,
  TrainerMembersTrainerMemberAttendanceResponseSchema,
  TrainerMembersTrainerMemberDietPlansResponseSchema,
  TrainerMembersTrainerMemberProgressEntriesResponseSchema,
  TrainerMembersTrainerMemberWorkoutPlansResponseSchema,
  type TrainerMembersBroadcastRequestPayload,
} from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/schemas/TrainerMembersDirectoryAndProfileProfileDataSchemas';
import type { TrainerMembersDietSnapshot } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/types/TrainerMembersDirectoryAndProfileDietSnapshot';
import type { TrainerMembersCreateMemberNote } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/types/TrainerMembersDirectoryAndProfileNoteTypes';
import type {
  TrainerMembersMember,
  TrainerMembersTrainerMemberAssessment,
} from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/types/TrainerMembersDirectoryAndProfileTypes';
import type { TrainerMembersWorkoutSnapshot } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/types/TrainerMembersDirectoryAndProfileWorkoutSnapshot';

export class TrainerMembersApiError extends Error {
  constructor(
    message: string,
    readonly errorCode: string,
    readonly statusCode: number,
  ) {
    super(message);
    this.name = 'TrainerMembersApiError';
  }
}

const throwMembersApiFailure = (response: unknown, fallbackCode: string): never => {
  const failure = response as {
    message?: string;
    errorCode?: string;
    statusCode?: number;
  };
  throw new TrainerMembersApiError(
    failure.message ?? '',
    failure.errorCode ?? fallbackCode,
    failure.statusCode ?? StatusCodes.INTERNAL_SERVER_ERROR,
  );
};

const parseMemberResponse = (raw: unknown) => {
  const response = TrainerMembersMemberDetailResponseSchema.parse(raw);
  if (!response.success) throwMembersApiFailure(response, 'MEMBER_REQUEST_FAILED');
  return response;
};

export const TrainerMembersApi = {
  fetchMembers: async (params?: Record<string, string>) => {
    const q = params ? '?' + new URLSearchParams(params).toString() : '';
    const response = await apiFetch<unknown>(`${TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_API.BASE}${q}`);
    return TrainerMembersMemberListResponseSchema.parse(response);
  },
  fetchMemberById: async (id: string) => {
    const response = await apiFetch<unknown>(TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_API.GET_ONE(id));
    return parseMemberResponse(response);
  },
  fetchMemberStats: async () => {
    const response = await apiFetch<unknown>(TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_API.STATS);
    return TrainerMembersMemberStatsResponseSchema.parse(response);
  },
  updateMember: async (id: string, body: Partial<TrainerMembersMember>, idempotencyKey: string) => {
    const response = await apiFetch<unknown>(TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_API.UPDATE(id), {
      method: 'PATCH',
      body: JSON.stringify(body),
      headers: { 'Idempotency-Key': idempotencyKey },
    });
    return parseMemberResponse(response);
  },
  updateMemberAssessment: async (id: string, assessment: TrainerMembersTrainerMemberAssessment, idempotencyKey: string) => {
    return TrainerMembersApi.updateMember(id, { assessment }, idempotencyKey);
  },
  assignDiet: async (memberId: string, diet: TrainerMembersDietSnapshot | null, idempotencyKey: string) =>
    TrainerMembersApi.updateMember(memberId, { assignedDietId: diet?.id, assignedDiet: diet ?? undefined }, idempotencyKey),
  assignWorkout: async (memberId: string, workout: TrainerMembersWorkoutSnapshot | null, idempotencyKey: string) =>
    TrainerMembersApi.updateMember(memberId, { assignedWorkoutId: workout?.id, assignedWorkout: workout ?? undefined }, idempotencyKey),
  fetchMemberAttendance: async (memberId: string) => {
    const response = await apiFetch<unknown>(TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_API.ATTENDANCE(memberId));
    return TrainerMembersTrainerMemberAttendanceResponseSchema.parse(response);
  },
  fetchDietPlans: async () => {
    const response = await apiFetch<unknown>(TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_API.DIET_PLANS);
    return TrainerMembersTrainerMemberDietPlansResponseSchema.parse(response);
  },
  fetchWorkoutPlans: async () => {
    const response = await apiFetch<unknown>(TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_API.WORKOUT_PLANS);
    return TrainerMembersTrainerMemberWorkoutPlansResponseSchema.parse(response);
  },
  addMemberNote: async (memberId: string, body: TrainerMembersCreateMemberNote, idempotencyKey: string) => {
    const response = await apiFetch<unknown>(TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_API.NOTES(memberId), {
      method: 'POST',
      body: JSON.stringify(body),
      headers: { 'Idempotency-Key': idempotencyKey },
    });
    return parseMemberResponse(response);
  },
  fetchMemberProgressEntries: async (memberId: string) => {
    const response = await apiFetch<unknown>(TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_API.PROGRESS_ENTRIES(memberId));
    return TrainerMembersTrainerMemberProgressEntriesResponseSchema.parse(response);
  },
  fetchBroadcastSummary: async () => {
    const raw = await apiFetch<unknown>(TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_API.BROADCAST);
    const response = TrainerMembersBroadcastSummaryResponseSchema.parse(raw);
    if (!response.success) throwMembersApiFailure(response, 'BROADCAST_SUMMARY_FAILED');
    return response;
  },
  sendBroadcast: async (body: TrainerMembersBroadcastRequestPayload, idempotencyKey: string) => {
    const raw = await apiFetch<unknown>(TRAINER_MEMBERS_DIRECTORY_AND_PROFILE_API.BROADCAST, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: { 'Idempotency-Key': idempotencyKey },
    });
    const response = TrainerMembersBroadcastSendResponseSchema.parse(raw);
    if (!response.success) throwMembersApiFailure(response, 'BROADCAST_SEND_FAILED');
    return response;
  },
};
