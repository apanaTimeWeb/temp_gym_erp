// RESPONSIBILITY: OpenAPI/Swagger response DTO schemas for support-tickets endpoints (Rules 12, 116).
// FLOW: Controllers @ApiResponse({ type: ... }) -> Swagger schema generation.

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  BranchSupportPriority,
  BranchSupportStatus,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-repositories/support-ticket.entity';

/** Swagger schema representing one message inside a support ticket thread. */
export class SupportTicketMessageResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: ['MANAGER', 'ADMIN', 'SUPERADMIN'] })
  senderRole!: 'MANAGER' | 'ADMIN' | 'SUPERADMIN';

  @ApiProperty({ example: 'Gym Manager' })
  senderName!: string;

  @ApiProperty({ example: 'Please check biometric scanner status.' })
  message!: string;

  @ApiProperty({ example: '2026-12-20T10:30:00.000Z' })
  sentAt!: string;

  @ApiPropertyOptional({ type: [String] })
  attachments?: string[];
}

/** Swagger schema representing a SupportTicket response record. */
export class SupportTicketResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'TICK-8021' })
  ticketNumber!: string;

  @ApiProperty({ example: 'Additional Biometric Fingerprint Scanner Request' })
  subject!: string;

  @ApiProperty({ example: 'Equipment & Maintenance' })
  category!: string;

  @ApiProperty({ enum: BranchSupportPriority })
  priority!: BranchSupportPriority;

  @ApiProperty({ enum: BranchSupportStatus })
  status!: BranchSupportStatus;

  @ApiProperty({ example: '2026-12-20T10:30:00.000Z' })
  createdAt!: string;

  @ApiProperty({ example: '2026-12-21T14:15:00.000Z' })
  updatedAt!: string;

  @ApiProperty({ example: 'Need extra biometric machine near studio entrance.' })
  description!: string;

  @ApiProperty({ type: [SupportTicketMessageResponseDto] })
  messages!: SupportTicketMessageResponseDto[];
}

/** Swagger schema representing branch support ticket KPIs matching frontend supportTicketKPIsSchema 1:1. */
export class SupportTicketKpisResponseDto {
  @ApiProperty({ example: 3 })
  totalTickets!: number;

  @ApiProperty({ example: 1 })
  openTickets!: number;

  @ApiProperty({ example: 1 })
  inProgressTickets!: number;

  @ApiProperty({ example: 1 })
  resolvedTickets!: number;
}

/** Swagger schema representing delete confirmation payload. */
export class SupportTicketDeleteResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;
}
