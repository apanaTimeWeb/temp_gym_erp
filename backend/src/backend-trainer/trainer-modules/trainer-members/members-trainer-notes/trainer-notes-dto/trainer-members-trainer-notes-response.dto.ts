// RESPONSIBILITY: Defines OpenAPI response DTOs matching FE Zod schemas 1:1 (Rules 12, 28, 82, 116).
// FLOW: Swagger/OpenAPI docs & controller contracts.

import { ApiProperty } from '@nestjs/swagger';

/** Member option item for selector dropdown. */
export class TrainerNotesMemberOptionDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() status!: string;
}

/** Envelope for GET /api/v1/trainer/trainer_members/notes-members. */
export class TrainerNotesSelectorEnvelopeDto {
  @ApiProperty({ example: true }) success!: true;
  @ApiProperty() message!: string;
  @ApiProperty({ type: Object }) data!: { members: TrainerNotesMemberOptionDto[] };
  @ApiProperty({ format: 'uuid' }) requestId!: string;
}

/** Envelope for note update/delete responses returning refreshed member note timeline. */
export class TrainerNotesMemberEnvelopeDto {
  @ApiProperty({ example: true }) success!: true;
  @ApiProperty() message!: string;
  @ApiProperty({ type: Object }) data!: Record<string, unknown>;
  @ApiProperty({ format: 'uuid' }) requestId!: string;
}
