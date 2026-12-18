import { MessageSquare, Plus, Clock, CheckCircle } from 'lucide-react';

/**
 * @description Provides the ManagerInquiriesPipelineKpiConstants implementation for the inquiries module.
 * @dependencies Only local module configuration and approved framework primitives.
 * @edge-case Preserves loading, empty, error, disabled, retry, and cancellation behavior defined by the owning module contract; does not introduce cross-feature business ownership.
 */
export const MANAGER_INQUIRIES_PIPELINE_KPI_CONFIG = [
  { key: 'total', label: 'Total Inquiries', labelKey: 'KPI_TOTAL_INQUIRIES', icon: MessageSquare, color: 'text-info-text', bg: 'bg-info-bg' },
  { key: 'new', label: 'New', labelKey: 'TEXT_STATUS_NEW', icon: Plus, color: 'text-warning-text', bg: 'bg-warning-bg' },
  { key: 'followUp', label: 'Follow Up', labelKey: 'TEXT_STATUS_FOLLOW_UP', icon: Clock, color: 'text-warning-text', bg: 'bg-warning-bg' },
  { key: 'converted', label: 'Converted', labelKey: 'TEXT_STATUS_CONVERTED', icon: CheckCircle, color: 'text-success-text', bg: 'bg-success-bg' },
] as const;
