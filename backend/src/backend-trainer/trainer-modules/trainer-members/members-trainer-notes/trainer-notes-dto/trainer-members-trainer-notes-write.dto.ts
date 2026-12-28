// RESPONSIBILITY: Validates PATCH /api/v1/trainer/trainer_members/:memberId/notes/:noteId payload (Rules 3, 12, 37).
// FLOW: CommandController -> ValidationPipe(whitelist, forbidNonWhitelisted) -> Orchestrator.

import { ApiProperty } from '@nestjs/swagger';

import { IsString, MaxLength, MinLength } from 'class-validator';

import { TRAINER_NOTES_BOUNDS } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-constants/trainer-members-trainer-notes.constants';

/** Request DTO matching FE TrainerMembersTrainerNotesFormSchema ({ text }) 1:1. */
export class UpdateTrainerNoteDto {
  @ApiProperty({
    minLength: TRAINER_NOTES_BOUNDS.MIN_TEXT_LENGTH,
    maxLength: TRAINER_NOTES_BOUNDS.MAX_TEXT_LENGTH,
  })
  @IsString()
  @MinLength(TRAINER_NOTES_BOUNDS.MIN_TEXT_LENGTH)
  @MaxLength(TRAINER_NOTES_BOUNDS.MAX_TEXT_LENGTH)
  text!: string;
}
