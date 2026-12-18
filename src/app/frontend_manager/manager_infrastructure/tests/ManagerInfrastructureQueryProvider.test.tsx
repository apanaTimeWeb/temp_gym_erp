import { useQueryClient } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import { useEffect, useState } from 'react';
import { describe, expect, it } from 'vitest';

import { ManagerInfrastructureQueryProvider } from '@/app/frontend_manager/manager_infrastructure/components/ManagerInfrastructureQueryProvider';
import { notifySessionInvalidated } from '@/lib/session_events';

function CacheProbe() {
  const queryClient = useQueryClient();
  const [hasCachedValue, setHasCachedValue] = useState(true);

  useEffect(() => {
    queryClient.setQueryData(['probe-key'], { ok: true });
    return queryClient.getQueryCache().subscribe(() => {
      setHasCachedValue(Boolean(queryClient.getQueryData(['probe-key'])));
    });
  }, [queryClient]);

  return <span data-testid="probe">{hasCachedValue ? 'cached' : 'empty'}</span>;
}

describe('ManagerInfrastructureQueryProvider', () => {
  it('clears the TanStack Query cache when the auth session is invalidated', () => {
    render(
      <ManagerInfrastructureQueryProvider>
        <CacheProbe />
      </ManagerInfrastructureQueryProvider>,
    );

    expect(screen.getByTestId('probe')).toHaveTextContent('cached');
    act(() => {
      notifySessionInvalidated();
    });
    expect(screen.getByTestId('probe')).toHaveTextContent('empty');
  });
});
