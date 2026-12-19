import { describe, expect, it } from 'vitest';

import { useSuperadminSystemOpsInfrastructureMainModel } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/hooks/useSuperadminSystemOpsInfrastructureMainModel';

import type { InfrastructureNode } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/types/superadmin_system_ops_infrastructure.types';

function makeNode(overrides: Partial<InfrastructureNode> & { id: string }): InfrastructureNode {
  return {
    name: `node-${overrides.id}`,
    region: 'ap-south-1',
    status: 'HEALTHY',
    cpuPercent: null,
    memoryPercent: null,
    diskPercent: null,
    lastChecked: '2026-10-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('useSuperadminSystemOpsInfrastructureMainModel', () => {
  it('preserves missing telemetry as unavailable rather than measured zero', () => {
    const result = useSuperadminSystemOpsInfrastructureMainModel([makeNode({ id: 'n1' })]);
    expect(result).toMatchObject({ withCpuCount: 0, withMemCount: 0, withDiskCount: 0, avgCpu: null, avgMem: null, avgDisk: null });
  });

  it('preserves real measured zero values', () => {
    const result = useSuperadminSystemOpsInfrastructureMainModel([
      makeNode({ id: 'n1', cpuPercent: 0, memoryPercent: 0, diskPercent: 0 }),
    ]);
    expect(result).toMatchObject({ withCpuCount: 1, withMemCount: 1, withDiskCount: 1, avgCpu: 0, avgMem: 0, avgDisk: 0 });
  });

  it('calculates resource averages and counts from node input', () => {
    const result = useSuperadminSystemOpsInfrastructureMainModel([
      makeNode({ id: 'n1', cpuPercent: 20, memoryPercent: 40, diskPercent: 60 }),
      makeNode({ id: 'n2', cpuPercent: 40, memoryPercent: 60, diskPercent: 80 }),
    ]);
    expect(result).toMatchObject({ withCpuCount: 2, withMemCount: 2, withDiskCount: 2, avgCpu: 30, avgMem: 50, avgDisk: 70 });
  });
});
