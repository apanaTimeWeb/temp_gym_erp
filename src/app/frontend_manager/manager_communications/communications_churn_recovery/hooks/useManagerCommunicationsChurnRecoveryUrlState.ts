// DATA FLOW: URL search params → sanitized churn reason/page state + PII-free search state → Logic hook.
'use client';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { CHURN_REASON_VALUES } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/constants/manager_communications_campaigns_shared.constants';

const MAX_PAGE_PARAM = 10000;

/**
 * @description Manages churn-recovery reason/page URL parameters with strict sanitization while keeping member-name search local to avoid PII in URL history.
 * @dependencies Next.js navigation hooks and module-local CHURN_REASON_VALUES.
 * @edge-case Strips forbidden `c_search`, malformed `c_reason`, and out-of-range `c_page` query parameters automatically.
 */
export function useManagerCommunicationsChurnRecoveryUrlState() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Member names are PII and must never be persisted in browser history or referrers.
  const [churnSearch, setChurnSearchState] = useState('');
  const rawReason = searchParams.get('c_reason') ?? 'all';
  const reasonIsValid = rawReason === 'all' || (CHURN_REASON_VALUES as readonly string[]).includes(rawReason);
  const churnReasonFilter = reasonIsValid ? rawReason : 'all';

  const rawPage = searchParams.get('c_page');
  const parsedPage = rawPage === null ? 1 : Number(rawPage);
  const pageSyntaxIsValid = rawPage === null || /^\d+$/.test(rawPage);
  const pageIsValid = pageSyntaxIsValid && Number.isSafeInteger(parsedPage) && parsedPage >= 1 && parsedPage <= MAX_PAGE_PARAM;
  const churnCurrentPage = pageIsValid ? parsedPage : 1;

  const updateURL = useCallback((params: Record<string, string | null>) => {
    const newParams = new URLSearchParams(searchParams.toString());
    newParams.delete('c_search');
    Object.entries(params).forEach(([key, value]) => {
      if (value === null) newParams.delete(key);
      else newParams.set(key, value);
    });
    const queryString = newParams.toString();
    router.replace(queryString ? `${pathname}?${queryString}` : pathname);
  }, [searchParams, pathname, router]);

  const setChurnSearch = useCallback((nextSearch: string) => {
    setChurnSearchState(nextSearch);
    updateURL({ c_search: null, c_page: null });
  }, [updateURL]);

  const setChurnReasonFilter = useCallback((nextReason: string) => {
    const safeReason = (CHURN_REASON_VALUES as readonly string[]).includes(nextReason) ? nextReason : 'all';
    updateURL({ c_reason: safeReason === 'all' ? null : safeReason, c_page: null });
  }, [updateURL]);

  const setChurnCurrentPage = useCallback((nextPage: number) => {
    const safePage = Number.isSafeInteger(nextPage) ? Math.min(Math.max(1, nextPage), MAX_PAGE_PARAM) : 1;
    updateURL({ c_page: safePage > 1 ? String(safePage) : null });
  }, [updateURL]);

  const resetFilters = useCallback(() => {
    setChurnSearchState('');
    updateURL({ c_search: null, c_reason: null, c_page: null });
  }, [updateURL]);

  // EFFECT: Remove forbidden PII `c_search` and normalize malformed reason/page params on direct URL entry.
  useEffect(() => {
    if (searchParams.has('c_search') || !reasonIsValid || !pageIsValid) {
      updateURL({
        c_search: null,
        c_reason: reasonIsValid && rawReason !== 'all' ? rawReason : null,
        c_page: pageIsValid && parsedPage > 1 ? String(parsedPage) : null,
      });
    }
  }, [pageIsValid, parsedPage, rawReason, reasonIsValid, searchParams, updateURL]);

  return {
    churnSearch,
    setChurnSearch,
    churnReasonFilter,
    setChurnReasonFilter,
    churnCurrentPage,
    setChurnCurrentPage,
    resetFilters,
  };
}
