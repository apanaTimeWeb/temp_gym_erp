// DATA FLOW: URL/local UI state or feature input → feature hook → module-owned TanStack Query/Zustand mutation/query → observable UI result.
'use client';
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useRef } from "react";

import { useTranslations } from 'next-intl';

import { useManagerInfrastructureDebounce } from "@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureDebounce";

import { getManagerInquiriesPipelineErrorMessage } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/utils/ManagerInquiriesPipelineDomainError';
import { generateManagerInquiriesPipelineIdempotencyKey, resolveManagerInquiriesPipelineIntentKey, type ManagerInquiriesIntentIdempotencyState } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/utils/ManagerInquiriesPipelineIdempotency';

import { MANAGER_INQUIRIES_PIPELINE_STATUS_VALUES } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/constants/manager_inquiries_pipeline.constants';
import { EMPTY_INQUIRY_FORM } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/constants/manager_inquiries_pipeline_form_defaults.constants';
import { ManagerInquiriesPipelineGenerateDefaultMessage as generateDefaultMessage } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/utils/ManagerInquiriesPipelineFormatters';
import { useManagerInquiriesPipelineMutations } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/hooks/useManagerInquiriesPipelineMutations';
import { useInquiriesQuery, useInquiryStatsQuery } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/hooks/useManagerInquiriesPipelineQueries';
import { useManagerInquiriesPipelineUiStore } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/state/useManagerInquiriesPipelineUiStore';
import { ManagerInquiriesPipelineBuildQueryParams } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/utils/ManagerInquiriesPipelineBuildQueryParams';
import type { InquiryFormValues } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/types/manager_inquiries_pipeline_form.types';
import type { ManagerInquiriesPipelineMessageType } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/types/manager_inquiries_pipeline_message.types';
import type { Inquiry, ManagerInquiriesPipelineViewModel, ManagerInquiriesPipelineWritePayload } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/types/manager_inquiries_pipeline.types';

/** @description Coordinates inquiries feature state, URL-synced filters/pagination, and idempotent mutations via TanStack Query + module UI store. */
export function useManagerInquiriesPipelineLogic(): ManagerInquiriesPipelineViewModel {
  const deleteKeyByIdRef = useRef(new Map<string, string>());
  const statusKeyByIdRef = useRef(new Map<string, ManagerInquiriesIntentIdempotencyState>());
  const saveKeyRef = useRef<ManagerInquiriesIntentIdempotencyState | null>(null);
  const convertKeyByIdRef = useRef(new Map<string, ManagerInquiriesIntentIdempotencyState>());
  const t = useTranslations('MANAGER_INQUIRIES_PIPELINE');
  const router = useRouter(); const pathname = usePathname(); const searchParams = useSearchParams(); const ui = useManagerInquiriesPipelineUiStore();
  const search = ui.search; const statusFilter = searchParams.get("status") || MANAGER_INQUIRIES_PIPELINE_STATUS_VALUES.ALL_FILTER; const dateFilter = searchParams.get("date") || "all"; const startDate = searchParams.get("startDate") || ""; const endDate = searchParams.get("endDate") || ""; const parsedPage = Number(searchParams.get("page") || "1"); const currentPage = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const debouncedSearch = useManagerInfrastructureDebounce(search, 300);
  const setUrlParam = useCallback((key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString()); if (value && !(key === "status" && value === MANAGER_INQUIRIES_PIPELINE_STATUS_VALUES.ALL_FILTER) && !(key === "date" && value === "all")) params.set(key, value); else params.delete(key); if (key !== "page") params.set("page", "1");
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [pathname, router, searchParams]);
  const queryParams = ManagerInquiriesPipelineBuildQueryParams({ currentPage, debouncedSearch, statusFilter, dateFilter, startDate, endDate });
  const listQuery = useInquiriesQuery(queryParams);
  const statsParams = (dateFilter !== 'all' || startDate || endDate) ? { range: dateFilter, ...(startDate ? { startDate } : {}), ...(endDate ? { endDate } : {}) } : undefined;
  const statsQuery = useInquiryStatsQuery(statsParams);
  const listRefetch = listQuery.refetch;
  const statsRefetch = statsQuery.refetch;
  const showUiToast = ui.showToast;
  const refresh = useCallback(async () => { await Promise.all([listRefetch(), statsRefetch()]); }, [listRefetch, statsRefetch]);
  const inquiries = useMemo(() => listQuery.data?.inquiries ?? [], [listQuery.data?.inquiries]);
  const errorMessage = listQuery.isError && listQuery.error ? getManagerInquiriesPipelineErrorMessage(listQuery.error, t('TEXT_GENERIC_ERROR')) : '';
  const { createInquiry, updateInquiry, deleteInquiry: removeInquiry, convertLead: convertLeadMutation, isCreating, isUpdating, isConverting } = useManagerInquiriesPipelineMutations({ showToast: showUiToast, onSuccessCallback: () => { ui.setShowModal(false); ui.setConvertLead(null); } });
  const openAdd = useCallback(() => { ui.setEditId(null); ui.setEditData(EMPTY_INQUIRY_FORM as InquiryFormValues); ui.setShowModal(true); }, [ui]);
  const openEdit = useCallback((inq: Inquiry) => { ui.setEditId(inq.id); ui.setEditData({ name: inq.name, phone: inq.phone, email: inq.email || "", interest: inq.interest, status: inq.status as InquiryFormValues["status"], source: inq.source || "Walk-in", notes: inq.notes || "" }); ui.setShowModal(true); }, [ui]);
  const saveInquiry = useCallback(async (data: ManagerInquiriesPipelineWritePayload) => {
    const signature = `${ui.editId ?? 'new'}:${JSON.stringify(data)}`;
    const nextIntent = resolveManagerInquiriesPipelineIntentKey(saveKeyRef.current, signature);
    saveKeyRef.current = nextIntent;
    if (ui.editId) {
      await updateInquiry({ id: ui.editId, data, idempotencyKey: nextIntent.key });
    } else {
      await createInquiry({ data, idempotencyKey: nextIntent.key });
    }
    if (saveKeyRef.current?.key === nextIntent.key) saveKeyRef.current = null;
  }, [createInquiry, ui.editId, updateInquiry]);
  const deleteInquiry = useCallback(async (id: string) => { const idempotencyKey = deleteKeyByIdRef.current.get(id) ?? generateManagerInquiriesPipelineIdempotencyKey(); deleteKeyByIdRef.current.set(id, idempotencyKey); await removeInquiry({ id, idempotencyKey }); deleteKeyByIdRef.current.delete(id); }, [removeInquiry]);
  const updateStatus = useCallback(async (id: string, status: string) => {
    const nextIntent = resolveManagerInquiriesPipelineIntentKey(statusKeyByIdRef.current.get(id), status);
    statusKeyByIdRef.current.set(id, nextIntent);
    await updateInquiry({ id, data: { status: status as InquiryFormValues["status"] }, idempotencyKey: nextIntent.key });
    if (statusKeyByIdRef.current.get(id)?.key === nextIntent.key) statusKeyByIdRef.current.delete(id);
  }, [updateInquiry]);
  const openMsg = useCallback((inq: Inquiry, type: ManagerInquiriesPipelineMessageType) => { ui.setMsgModal({ open: true, type, recipient: { name: inq.name, phone: inq.phone, email: inq.email || "" }, message: generateDefaultMessage({ greeting: t('TEXT_DEFAULT_MESSAGE_GREETING', { name: inq.name }), details: t('TEXT_DEFAULT_MESSAGE_RECEIVED', { interest: inq.interest }), signoff: t('TEXT_DEFAULT_MESSAGE_SIGNOFF') }) }); }, [t, ui]);
  const openBulkMsg = useCallback((type: ManagerInquiriesPipelineMessageType) => {
    const targetInquiries = ui.selectedIds.length > 0 ? inquiries.filter((inq) => ui.selectedIds.includes(inq.id)) : inquiries;
    const recipients = targetInquiries.map((inq) => ({ name: inq.name, phone: inq.phone, email: inq.email || "" }));
    ui.setBulkMsgModal({ open: true, type, recipients });
  }, [inquiries, ui]);
  const toggleSelectAll = useCallback((selectAll: boolean) => ui.setSelectedIds(selectAll ? inquiries.map((inq) => inq.id) : []), [inquiries, ui]);
  const toggleSelectOne = useCallback((id: string) => ui.setSelectedIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]), [ui]);
  const openConvert = useCallback((inq: Inquiry) => ui.setConvertLead(inq), [ui]);
  const hasActiveFilters = Boolean(search.trim() || statusFilter !== MANAGER_INQUIRIES_PIPELINE_STATUS_VALUES.ALL_FILTER || dateFilter !== 'all' || startDate || endDate);
  const clearFilters = useCallback(() => {
    ui.setSearch('');
    const params = new URLSearchParams(searchParams.toString());
    params.delete('status');
    params.delete('date');
    params.delete('startDate');
    params.delete('endDate');
    params.set('page', '1');
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [pathname, router, searchParams, ui]);

  return {
    inquiries, stats: statsQuery.data ?? null, statsPending: statsQuery.isPending, statsError: statsQuery.isError ? statsQuery.error : null, isPending: listQuery.isPending, isError: listQuery.isError, errorMessage, totalInquiries: listQuery.data?.total ?? 0, toast: ui.toast, showToast: ui.showToast, hideToast: ui.hideToast,
    search, debouncedSearch, setSearch: (value) => { ui.setSearch(value); setUrlParam("page", "1"); }, statusFilter, setStatusFilter: (value) => setUrlParam("status", value), dateFilter, setDateFilter: (value) => setUrlParam("date", value), startDate, endDate, setStartDate: (value: string) => setUrlParam("startDate", value), setEndDate: (value: string) => setUrlParam("endDate", value), currentPage, setCurrentPage: (value) => setUrlParam("page", String(value)), hasActiveFilters, clearFilters,
    selectedIds: ui.selectedIds, toggleSelectAll, toggleSelectOne, clearSelection: () => ui.setSelectedIds([]), showModal: ui.showModal, setShowModal: ui.setShowModal, editId: ui.editId, editData: ui.editData, saving: isCreating || isUpdating, openAdd, openEdit, saveInquiry, deleteInquiry, updateStatus,
    msgModal: ui.msgModal, openMsg, closeMsg: () => ui.setMsgModal(null), bulkMsgModal: ui.bulkMsgModal, openBulkMsg, closeBulkMsg: () => ui.setBulkMsgModal(null), convertLead: ui.convertLead, openConvert, closeConvert: () => ui.setConvertLead(null), convertLeadMutation: async (args: { id: string; data: Record<string, unknown> }) => {
      const signature = JSON.stringify(args.data);
      const nextIntent = resolveManagerInquiriesPipelineIntentKey(convertKeyByIdRef.current.get(args.id), signature);
      convertKeyByIdRef.current.set(args.id, nextIntent);
      const res = await convertLeadMutation({ ...args, idempotencyKey: nextIntent.key });
      if (convertKeyByIdRef.current.get(args.id)?.key === nextIntent.key) convertKeyByIdRef.current.delete(args.id);
      return res;
    }, isConverting, refresh };
}
