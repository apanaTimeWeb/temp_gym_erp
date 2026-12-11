// RESPONSIBILITY: Main page coordinator for Manager Support Tickets.
'use client';
import ManagerSupportTicketsKPIs from '@/app/frontend_manager/manager_help_support/support_tickets/components/ManagerSupportTicketsKPIs';
import ManagerSupportTicketsToolbar from '@/app/frontend_manager/manager_help_support/support_tickets/components/ManagerSupportTicketsToolbar';
import ManagerSupportTicketsTable from '@/app/frontend_manager/manager_help_support/support_tickets/components/ManagerSupportTicketsTable';
import ManagerSupportTicketsCreateModal from '@/app/frontend_manager/manager_help_support/support_tickets/components/ManagerSupportTicketsCreateModal';
import ManagerSupportTicketsThreadDrawer from '@/app/frontend_manager/manager_help_support/support_tickets/components/ManagerSupportTicketsThreadDrawer';
import { useManagerSupportTicketsLogic } from '@/app/frontend_manager/manager_help_support/support_tickets/hooks/useManagerSupportTicketsLogic';

export default function ManagerSupportTicketsMain() {
  const {
    tickets,
    kpis,
    isPending,
    isError,
    statusFilter,
    setStatusFilter,
    categoryFilter,
    setCategoryFilter,
    search,
    setSearch,
    isCreateModalOpen,
    setIsCreateModalOpen,
    selectedTicket,
    setSelectedTicket,
    handleCreateTicket,
    handleSendReply,
    isCreating,
    isReplying,
  } = useManagerSupportTicketsLogic();

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-7xl mx-auto" data-testid="manager_support-main-container">
      <div className="relative overflow-hidden rounded-2xl border border-fuchsia-500/30 bg-card dark:bg-gradient-to-br dark:from-[#261433] dark:via-[#141B2D] dark:to-[#0C1220] p-5 sm:p-6 shadow-card">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#D946EF] via-[#38BDF8] to-transparent" />
        <h1 className="relative text-page-title font-extrabold text-text-primary">Help & Operations Support</h1>
        <p className="relative text-sm text-text-secondary mt-1">Direct communication with Head Admin, management escalations, and technical issue tracking.</p>
      </div>

      <ManagerSupportTicketsKPIs kpis={kpis} />

      <ManagerSupportTicketsToolbar
        search={search}
        setSearch={setSearch}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        categoryFilter={categoryFilter}
        setCategoryFilter={setCategoryFilter}
        onOpenCreate={() => setIsCreateModalOpen(true)}
      />

      <ManagerSupportTicketsTable
        tickets={tickets}
        onSelectTicket={(t) => setSelectedTicket(t)}
      />

      <ManagerSupportTicketsCreateModal
        open={isCreateModalOpen}
        saving={isCreating}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateTicket}
      />

      <ManagerSupportTicketsThreadDrawer
        ticket={selectedTicket}
        onClose={() => setSelectedTicket(null)}
        onSendReply={handleSendReply}
        isReplying={isReplying}
      />
    </div>
  );
}

