import { z } from 'zod';

/** Source evidence: original TrainerMembersTrainerMemberNoteSchema, selector options, and GET_ONE response. */
export const TrainerMembersTrainerNotesNoteSchema = z.object({
  id: z.string(),
  text: z.string(),
  date: z.string(),
});

export const TrainerMembersTrainerNotesMemberOptionSchema = z.object({
  id: z.string(),
  name: z.string(),
  status: z.string().optional(),
  fitnessGoal: z.string().optional(),
});

export const TrainerMembersTrainerNotesSelectorResponseSchema = z.discriminatedUnion('success', [
  z.object({
    success: z.literal(true),
    requestId: z.string().min(1),
    message: z.string(),
    data: z.object({ members: z.array(TrainerMembersTrainerNotesMemberOptionSchema) }),
  }),
  z.object({
    success: z.literal(false),
    requestId: z.string().min(1),
    message: z.string(),
    data: z.null(),
    error: z.string().optional(),
    errorCode: z.string().min(1),
    statusCode: z.number().int().min(400).max(599),
    validationErrors: z.array(z.object({ field: z.string(), message: z.string() })).optional(),
  }),
]);

export const TrainerMembersTrainerNotesMemberSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    trainerNotes: z.array(TrainerMembersTrainerNotesNoteSchema).optional(),
  })
  .passthrough();

export const TrainerMembersTrainerNotesFormSchema = z.object({
  text: z.string().trim().min(1, 'ERR_NOTE_REQUIRED').max(2000, 'ERR_NOTE_TOO_LONG'),
});

export const TrainerMembersTrainerNotesResponseSchema = z.discriminatedUnion('success', [
  z.object({
    success: z.literal(true),
    requestId: z.string().min(1),
    message: z.string(),
    data: TrainerMembersTrainerNotesMemberSchema,
  }),
  z.object({
    success: z.literal(false),
    requestId: z.string().min(1),
    message: z.string(),
    data: z.null(),
    error: z.string().optional(),
    errorCode: z.string().min(1),
    statusCode: z.number().int().min(400).max(599),
    validationErrors: z.array(z.object({ field: z.string(), message: z.string() })).optional(),
  }),
]);

export type TrainerMembersTrainerNotesMemberOption = z.infer<typeof TrainerMembersTrainerNotesMemberOptionSchema>;
