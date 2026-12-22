// RESPONSIBILITY: Module UI state for Manager Support Tickets (transient modal, drawer ID selection, and filter controls).
import { create } from 'zustand';

interface ManagerSupportTicketsUiState {
  statusFilter: string;
  categoryFilter: string;
  search: string;
  isCreateModalOpen: boolean;
  selectedTicketId: string | null;

  setStatusFilter: (st: string) => void;
  setCategoryFilter: (cat: string) => void;
  setSearch: (s: string) => void;
  setIsCreateModalOpen: (open: boolean) => void;
  setSelectedTicketId: (id: string | null) => void;
}

export const useManagerSupportTicketsUiStore = create<ManagerSupportTicketsUiState>((set) => ({
  statusFilter: 'ALL',
  categoryFilter: 'ALL',
  search: '',
  isCreateModalOpen: false,
  selectedTicketId: null,

  setStatusFilter: (statusFilter) => set({ statusFilter }),
  setCategoryFilter: (categoryFilter) => set({ categoryFilter }),
  setSearch: (search) => set({ search }),
  setIsCreateModalOpen: (isCreateModalOpen) => set({ isCreateModalOpen }),
  setSelectedTicketId: (selectedTicketId) => set({ selectedTicketId }),
}));
