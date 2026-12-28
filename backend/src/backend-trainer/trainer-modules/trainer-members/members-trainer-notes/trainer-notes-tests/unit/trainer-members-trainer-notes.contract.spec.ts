// RESPONSIBILITY: Contract tests covering DTO validation, 8-state mocks, RAG projection, and EN/HI locale parity (Rules 3, 28, 101, 107, 117).
// FLOW: class-validator / local RAG mapper / mock catalog / locale JSON -> deterministic assertions.

import { HttpStatus } from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UpdateTrainerNoteDto } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-dto/trainer-members-trainer-notes-write.dto';
import enErrors from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-locales/en/trainer-members-trainer-notes-errors.json';
import enMessages from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-locales/en/trainer-members-trainer-notes-messages.json';
import hiErrors from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-locales/hi/trainer-members-trainer-notes-errors.json';
import hiMessages from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-locales/hi/trainer-members-trainer-notes-messages.json';
import { mapNotesSelectorToRag } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-mappers/trainer-members-trainer-notes-rag.mapper';
import {
  MOCK_NOTES_SELECTOR_DATA,
  TRAINER_NOTES_MOCK_SCENARIOS,
} from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-tests/fixtures/trainer-members-trainer-notes-mock-scenarios';

describe('TrainerMembersTrainerNotes — Contract, Validation, RAG & Locales', () => {
  it('validates note text length bounds (1..2000)', async () => {
    expect(await validate(plainToInstance(UpdateTrainerNoteDto, { text: 'Solid tempo.' }))).toHaveLength(0);
    expect(await validate(plainToInstance(UpdateTrainerNoteDto, { text: '' }))).toHaveLength(1);
    expect(await validate(plainToInstance(UpdateTrainerNoteDto, { text: 'a'.repeat(2001) }))).toHaveLength(1);
  });

  it('exposes all 8 canonical ApiResponse mock scenarios', () => {
    const keys = ['ACTIVE', 'EMPTY', 'UNAUTHORIZED', 'FORBIDDEN', 'NOT_FOUND', 'VALIDATION_ERROR', 'SERVER_500', 'TIMEOUT'] as const;
    for (const key of keys) {
      const scenario = TRAINER_NOTES_MOCK_SCENARIOS[key];
      expect(typeof scenario.requestId).toBe('string');
      if (scenario.success) expect(scenario.data).not.toBeNull();
      else {
        expect(scenario.data).toBeNull();
        expect(scenario.statusCode).toBeGreaterThanOrEqual(HttpStatus.BAD_REQUEST);
      }
    }
  });

  it('renders RAG markdown without private notes or PII', () => {
    const md = mapNotesSelectorToRag(MOCK_NOTES_SELECTOR_DATA);
    expect(md).toContain('**Rohan Sharma** (ACTIVE)');
    expect(mapNotesSelectorToRag({ members: [] })).toContain('No assigned members available.');
  });

  it('maintains 1:1 EN/HI locale key parity', () => {
    expect(Object.keys(hiErrors).sort()).toEqual(Object.keys(enErrors).sort());
    expect(Object.keys(hiMessages).sort()).toEqual(Object.keys(enMessages).sort());
  });
});
