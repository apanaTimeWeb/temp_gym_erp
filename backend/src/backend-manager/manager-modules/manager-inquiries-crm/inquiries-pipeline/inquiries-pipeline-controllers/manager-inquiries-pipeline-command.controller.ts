// RESPONSIBILITY: Thin command HTTP controller for inquiry create, update, delete, and convert mutations (Rules 9, 12, 44, 48, 83, 103).
// FLOW: JwtAuthGuard + RolesGuard(MANAGER) -> CommandController -> Orchestrator -> ApiSuccess<T> (idempotent, audited, outbox).

import { Body, Controller, Delete, Headers, HttpStatus, Param, Patch, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RATE_LIMIT_TIERS } from '@/core/config/rate-limit.config';
import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { Idempotent } from '@/core/decorators/idempotent.decorator';
import { RateLimitTier } from '@/core/decorators/rate-limit-tier.decorator';
import { CurrentUser, Roles } from '@/core/decorators/roles.decorator';

import { ConvertInquiryLeadDto } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-dto/manager-inquiries-pipeline-convert.dto';
import {
  InquiryConvertResponseDto,
  InquiryDeleteResponseDto,
  InquiryResponseDto,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-dto/manager-inquiries-pipeline-response.dto';
import { UpdateInquiryDto } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-dto/manager-inquiries-pipeline-update.dto';
import { CreateInquiryDto } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-dto/manager-inquiries-pipeline-write.dto';
import { InquiryUnauthenticatedException } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-exceptions/manager-inquiries-pipeline.exceptions';
import { ManagerInquiriesPipelineOrchestratorService } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-services/manager-inquiries-pipeline-orchestrator.service';

import type {
  InquiryConvertResultWire,
  InquiryDeleteResultWire,
  InquiryWire,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-types/manager-inquiries-pipeline.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

/** Write controller enforcing UUIDv4 Idempotency-Key across all 4 inquiry pipeline mutations. */
@ApiTags('Manager — Inquiries Pipeline')
@ApiBearerAuth('jwt')
@Roles(UserRole.MANAGER)
@Controller('manager/inquiries')
export class ManagerInquiriesPipelineCommandController {
  constructor(private readonly orchestrator: ManagerInquiriesPipelineOrchestratorService) {}

  /** Creates a new CRM inquiry in the authenticated manager's branch. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post()
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiOperation({ summary: 'Create a new inquiry lead' })
  @ApiResponse({ status: HttpStatus.CREATED, type: InquiryResponseDto })
  async createInquiry(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Body() dto: CreateInquiryDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: InquiryWire; requestId: string }> {
    if (!actor) throw new InquiryUnauthenticatedException();
    const result = await this.orchestrator.createInquiry(actor, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Atomically converts an inquiry lead into an active member + subscription + optional payment/ledger. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Post(':id/convert')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Inquiry UUID to convert.' })
  @ApiOperation({ summary: 'Convert an inquiry lead into an active gym member' })
  @ApiResponse({ status: HttpStatus.CREATED, type: InquiryConvertResponseDto })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Already converted or duplicate active member.' })
  async convertLead(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() dto: ConvertInquiryLeadDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: InquiryConvertResultWire; requestId: string }> {
    if (!actor) throw new InquiryUnauthenticatedException();
    const result = await this.orchestrator.convertLead(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Partially updates an inquiry lead (fields, status, or follow-up logs). */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Patch(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Inquiry UUID to update.' })
  @ApiOperation({ summary: 'Update an existing inquiry lead' })
  @ApiResponse({ status: HttpStatus.OK, type: InquiryResponseDto })
  async updateInquiry(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateInquiryDto,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: InquiryWire; requestId: string }> {
    if (!actor) throw new InquiryUnauthenticatedException();
    const result = await this.orchestrator.updateInquiry(actor, id, dto, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }

  /** Soft-deletes an inquiry lead strictly scoped to caller branch. */
  @Idempotent()
  @RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_WRITE)
  @Delete(':id')
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiParam({ name: 'id', description: 'Inquiry UUID to soft-delete.' })
  @ApiOperation({ summary: 'Soft-delete an inquiry lead' })
  @ApiResponse({ status: HttpStatus.OK, type: InquiryDeleteResponseDto })
  async deleteInquiry(
    @CurrentUser() actor: AuthenticatedActor | undefined,
    @Param('id') id: string,
    @Headers(HTTP_HEADERS.IDEMPOTENCY_KEY) key: string | undefined,
    @Headers(HTTP_HEADERS.X_IDEMPOTENCY_KEY) altKey: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true; message: string; data: InquiryDeleteResultWire; requestId: string }> {
    if (!actor) throw new InquiryUnauthenticatedException();
    const result = await this.orchestrator.deleteInquiry(actor, id, key ?? altKey);
    res.status(result.statusCode);
    if (result.replayed) res.setHeader(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    return result.body;
  }
}
