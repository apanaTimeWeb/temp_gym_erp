// RESPONSIBILITY: Unit regression tests covering hostname normalization, XSS logo URL sanitization, color fallback, RAG gymId redaction, real requestId, and 8-state harness.
// FLOW: Jest -> PublicBrandingResolverQueryService with mocked MasterDataSourceProvider, TenantContextService, and ReadRepository.

import { mapPublicBrandingToRag } from '@/backend-public/public-modules/public-branding/branding-resolver/branding-resolver-mappers/public-branding-resolver-rag.mapper';
import { PublicBrandingResolverQueryService } from '@/backend-public/public-modules/public-branding/branding-resolver/branding-resolver-services/public-branding-resolver-query.service';
import {
  FIXTURE_DOMAIN_ROW,
  FIXTURE_GYM_ID,
  FIXTURE_REQUEST_ID,
} from '@/backend-public/public-modules/public-branding/branding-resolver/branding-resolver-tests/fixtures/public-branding-resolver.fixtures';
import { runPublicBrandingHarness } from '@/backend-public/public-modules/public-branding/branding-resolver/branding-resolver-tests/harness/public-branding-resolver.harness';

import type { PublicBrandingResolverReadRepository } from '@/backend-public/public-modules/public-branding/branding-resolver/branding-resolver-repositories/public-branding-resolver-read.repository';
import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import type { DataSource } from 'typeorm';

interface Sut {
  service: PublicBrandingResolverQueryService;
  readRepo: jest.Mocked<PublicBrandingResolverReadRepository>;
}

describe('PublicBrandingResolverQueryService', () => {
  function buildSut(): Sut {
    const masterDb = {
      getDataSource: jest.fn().mockResolvedValue({} as DataSource),
    } as unknown as MasterDataSourceProvider;
    const tenantContext = {
      getRequestId: jest.fn().mockReturnValue(FIXTURE_REQUEST_ID),
    } as unknown as TenantContextService;
    const readRepo = {
      findVerifiedByHost: jest.fn(),
    } as unknown as jest.Mocked<PublicBrandingResolverReadRepository>;
    return {
      service: new PublicBrandingResolverQueryService(masterDb, tenantContext, readRepo),
      readRepo,
    };
  }

  it('returns default branding for blank or malformed hostnames without querying DB', async () => {
    const { service, readRepo } = buildSut();
    const res1 = await service.resolveBranding('');
    const res2 = await service.resolveBranding('bad..host.com');
    const res3 = await service.resolveBranding('-evil.com');
    expect(res1.data.isCustomDomain).toBe(false);
    expect(res2.data.isCustomDomain).toBe(false);
    expect(res3.data.isCustomDomain).toBe(false);
    expect(res1.requestId).toBe(FIXTURE_REQUEST_ID);
    expect(readRepo.findVerifiedByHost).not.toHaveBeenCalled();
  });

  it('resolves verified active custom domain and sanitizes protocol/color', async () => {
    const { service, readRepo } = buildSut();
    readRepo.findVerifiedByHost.mockResolvedValueOnce({
      ...FIXTURE_DOMAIN_ROW,
      logo_url: 'javascript:alert(1)',
      primary_color: 'not-a-color',
    });

    const res = await service.resolveBranding('https://APP.IRONHOUSE.TEST:443/login');
    expect(res.data.isCustomDomain).toBe(true);
    expect(res.data.gymName).toBe('Iron House Gym');
    expect(res.data.logoUrl).toBeNull();
    expect(res.data.primaryColor).toBe('#F5B841');
    expect(res.requestId).toBe(FIXTURE_REQUEST_ID);
    expect(readRepo.findVerifiedByHost).toHaveBeenCalledWith(expect.anything(), 'app.ironhouse.test');
  });

  it('returns default branding when domain is not found in DB', async () => {
    const { service, readRepo } = buildSut();
    readRepo.findVerifiedByHost.mockResolvedValueOnce(null);
    const res = await service.resolveBranding('unknown.example.com');
    expect(res.data.isCustomDomain).toBe(false);
    expect(res.data.gymName).toBe('Smart Gym 360');
  });

  it('omits internal gymId UUID from RAG markdown output', async () => {
    const { service, readRepo } = buildSut();
    readRepo.findVerifiedByHost.mockResolvedValueOnce(FIXTURE_DOMAIN_ROW);
    const res = await service.resolveBranding('app.ironhouse.test');
    const rag = mapPublicBrandingToRag(res.data);
    expect(rag).not.toContain(FIXTURE_GYM_ID);
    expect(rag).toContain('Iron House Gym');
    expect(rag).toContain('#12AB34');
  });

  it('validates all 8 canonical mock harness scenarios', () => {
    const harness = runPublicBrandingHarness();
    expect(Object.keys(harness)).toHaveLength(8);
    expect(Object.values(harness).every(Boolean)).toBe(true);
  });
});
