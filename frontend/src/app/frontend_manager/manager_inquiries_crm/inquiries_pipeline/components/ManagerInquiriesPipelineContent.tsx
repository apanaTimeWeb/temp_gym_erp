// RESPONSIBILITY: Renders ManagerInquiriesPipelineContent's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { useTranslations } from 'next-intl';

import ManagerToast from '@/components/ui/manager_toast/ManagerToast';

import ManagerInquiriesPipelineBulkMessageModal from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/components/ManagerInquiriesPipelineBulkMessageModal';
import ManagerInquiriesPipelineConvertLeadModal from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/components/ManagerInquiriesPipelineConvertLeadModal';
import ManagerInquiriesPipelineKPIs from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/components/ManagerInquiriesPipelineKPIs';
import ManagerInquiriesPipelineMessageModal from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/components/ManagerInquiriesPipelineMessageModal';
import ManagerInquiriesPipelineModal from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/components/ManagerInquiriesPipelineModal';
import ManagerInquiriesPipelineLeadDetailsDrawer from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/components/ManagerInquiriesPipelineLeadDetailsDrawer';
import { ManagerInquiriesPipelineSectionBoundary } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/components/ManagerInquiriesPipelineSectionBoundary';
import ManagerInquiriesPipelineTable from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/components/ManagerInquiriesPipelineTable';
import ManagerInquiriesPipelineToolbar from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/components/ManagerInquiriesPipelineToolbar';
import { useManagerInquiriesPipelineLogic } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/hooks/useManagerInquiriesPipelineLogic';


/** @description Renders the ManagerInquiriesPipelineContent component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (10 documented module/import dependencies).. @edge-case Preserves modal lifecycle. */
export function ManagerInquiriesPipelineContent() {
  const t = useTranslations('MANAGER_INQUIRIES_PIPELINE');

  const { toast, hideToast, msgModal, closeMsg, bulkMsgModal, closeBulkMsg, clearSelection } = useManagerInquiriesPipelineLogic();

  return (
    <div className="min-h-full pb-10">
      
      <div className="p-4 sm:p-6 space-y-5">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-primary" />
          <h1 className="relative text-page-title font-extrabold text-text-primary">{t('COPY_INQUIRIES')}</h1>
        </div>
        <ManagerInquiriesPipelineSectionBoundary
          sectionName="kpis"
          fallbackTitle={t('COPY_ERROR_LOAD_KPIS')}
          retryLabel={t('COPY_TRY_AGAIN')}
        >
          <ManagerInquiriesPipelineKPIs />
        </ManagerInquiriesPipelineSectionBoundary>
        <div className="space-y-4">
          <ManagerInquiriesPipelineToolbar />
          <ManagerInquiriesPipelineSectionBoundary
            sectionName="table"
            fallbackTitle={t('TEXT_GENERIC_ERROR')}
            retryLabel={t('COPY_TRY_AGAIN')}
          >
            <ManagerInquiriesPipelineTable />
          </ManagerInquiriesPipelineSectionBoundary>
        </div>
      </div>

      <ManagerInquiriesPipelineModal />
      <ManagerInquiriesPipelineConvertLeadModal />
      <ManagerInquiriesPipelineLeadDetailsDrawer />

      {msgModal?.open && (
        <ManagerInquiriesPipelineMessageModal data-testid="manager_inquiries-managerinquiriescontent-managerinquiriesmessagemodal-2"
          open={msgModal.open}
          type={msgModal.type}
          recipient={msgModal.recipient}
          message={msgModal.message}
          onClose={closeMsg}
        />
      )}

      {bulkMsgModal?.open && (
        <ManagerInquiriesPipelineBulkMessageModal data-testid="manager_inquiries-managerinquiriescontent-managerinquiriesbulkmessagemodal-3"
          open={bulkMsgModal.open}
          type={bulkMsgModal.type}
          recipients={bulkMsgModal.recipients}
          onClose={() => { closeBulkMsg(); clearSelection(); }}
        />
      )}

      {toast && <ManagerToast data-testid="manager_inquiries-managerinquiriescontent-managertoast-4" message={toast.message} type={toast.type} onClose={hideToast} />}
    </div>
  );
}
