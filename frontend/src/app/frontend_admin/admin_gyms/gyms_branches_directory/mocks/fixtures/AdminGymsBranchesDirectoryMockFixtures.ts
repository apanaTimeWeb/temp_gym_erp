// RESPONSIBILITY: Owns module-specific MSW fixture data for the Admin branches feature.
// DATA FLOW: seed fixtures → module-owned in-memory mock state → MSW handlers/tests → feature query result (admin_branches/branches_directory/mocks/fixtures/AdminGymsBranchesDirectoryMockFixtures.ts)

import { ADMIN_BRANCH_STAFF_STATUS, ADMIN_BRANCH_STUDENT_STATUS, BRANCH_STATUS } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/constants/AdminGymsBranchesDirectoryConstants';
import type { Branch } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/types/AdminGymsBranchesDirectoryTypes';

export const MOCK_BRANCHES: Branch[] = [
  {
    id: '11111111-1111-4111-8111-111111111101', name: 'Andheri East', location: 'Mumbai', status: BRANCH_STATUS.ACTIVE, currency: 'INR', revenue: 185000, expenses: 72000, studentsCount: 420, staffCount: 18,
    branchCode: 'AE01', gstNumber: '27ABCDE1234F1Z1', address: 'Andheri East, Mumbai', contactPhone: '+91 98765 43210', contactEmail: 'andheri@example.com', openingTime: '06:00', closingTime: '22:00', maxCapacity: 600, currentOccupancy: 320, equipmentCount: 96,
    revenueItems: [
      { id: 'd54c9796-726e-47d9-854f-530f1ecabd10', label: 'Membership collections', amount: 132000, method: 'UPI', date: '2026-09-18' },
      { id: '00443cb4-b411-43cd-9cb4-1de425da9f63', label: 'Personal training', amount: 32000, method: 'Card', date: '2026-09-17' },
      { id: 'c9d53d33-4891-4e67-8a30-1ef0fb59c8c3', label: 'Store sales', amount: 21000, method: 'Cash', date: '2026-09-16' },
    ],
    expenseItems: [
      { id: '5e328202-32fb-4f1d-8190-92324a11d65c', label: 'Payroll', amount: 42000, category: 'Payroll', date: '2026-09-15' },
      { id: 'd54c6de6-fe80-4549-9d10-8c5631b5dd47', label: 'Utilities', amount: 18000, category: 'Utilities', date: '2026-09-12' },
      { id: '9ceab067-261d-44f4-981c-102c5d78426a', label: 'Supplies', amount: 12000, category: 'Supplies', date: '2026-09-10' },
    ],
    staffList: [
      { id: 'd8613638-7160-49a3-b91c-d69fba704bd5', name: 'Rohit Mehta', role: 'Manager', shift: 'Morning', status: ADMIN_BRANCH_STAFF_STATUS.ACTIVE },
      { id: '3a329ff4-ca7a-4ac4-857a-8db89ae7a575', name: 'Priya Shah', role: 'Trainer', shift: 'Evening', status: ADMIN_BRANCH_STAFF_STATUS.ACTIVE },
      { id: '2f55f294-38cf-46e2-a878-a457755c55b1', name: 'Aman Khan', role: 'Front Desk', shift: 'Morning', status: 'on-leave' },
    ],
    studentList: [
      { id: '92cab079-1fa2-4900-be80-a3ef4cba0f6c', name: 'Neha Verma', plan: 'Gold Annual', status: ADMIN_BRANCH_STUDENT_STATUS.ACTIVE, joinDate: '2026-02-04' },
      { id: 'a454dbca-4fd5-4457-abc7-b3774be512f6', name: 'Arjun Rao', plan: 'Premium Monthly', status: ADMIN_BRANCH_STUDENT_STATUS.ACTIVE, joinDate: '2026-07-11' },
      { id: '72bb33e5-aa5f-477c-bf12-3c14098b2ae7', name: 'Karan Patel', plan: 'Silver Monthly', status: ADMIN_BRANCH_STUDENT_STATUS.EXPIRED, joinDate: '2025-09-01' },
    ],
  },
  {
    id: '11111111-1111-4111-8111-111111111102', name: 'Bandra West', location: 'Mumbai', status: BRANCH_STATUS.ACTIVE, currency: 'INR', revenue: 142000, expenses: 61000, studentsCount: 340, staffCount: 15,
    branchCode: 'BW02', gstNumber: '27ABCDE1234F1Z2', address: 'Bandra West, Mumbai', contactPhone: '+91 98765 54321', contactEmail: 'bandra@example.com', openingTime: '06:30', closingTime: '22:30', maxCapacity: 480, currentOccupancy: 265, equipmentCount: 81,
    revenueItems: [{ id: '3cca2c15-88be-441e-9e34-df0c6df00e92', label: 'Membership collections', amount: 101000, method: 'UPI', date: '2026-09-18' }, { id: 'e46e6c11-2fc2-48a0-a8a2-9c52b1331742', label: 'Personal training', amount: 25000, method: 'Bank', date: '2026-09-17' }],
    expenseItems: [{ id: '1d53e365-6b15-4f0e-a791-a49e4007d8c4', label: 'Payroll', amount: 36000, category: 'Payroll', date: '2026-09-15' }, { id: 'bddda033-5bd4-441a-8ba1-9ec2541dad7d', label: 'Rent', amount: 25000, category: 'Rent', date: '2026-09-01' }],
    staffList: [{ id: 'a40db879-c164-4af7-91bf-d48eee2d0b27', name: 'Sahil Joshi', role: 'Manager', shift: 'Morning', status: ADMIN_BRANCH_STAFF_STATUS.ACTIVE }, { id: 'f5acd81a-306a-49f1-87e2-476538d2f903', name: 'Maya Singh', role: 'Trainer', shift: 'Evening', status: ADMIN_BRANCH_STAFF_STATUS.ACTIVE }],
    studentList: [{ id: 'c44601d0-253a-47cb-9679-ca1f2c49794d', name: 'Isha Desai', plan: 'Gold Annual', status: ADMIN_BRANCH_STUDENT_STATUS.ACTIVE, joinDate: '2026-03-12' }, { id: '7c8f3b95-157b-40b3-8745-4dad0d8640b8', name: 'Vikram Sen', plan: 'Silver Monthly', status: ADMIN_BRANCH_STUDENT_STATUS.EXPIRED, joinDate: '2025-08-09' }],
  },
  {
    id: '11111111-1111-4111-8111-111111111103', name: 'Powai', location: 'Mumbai', status: BRANCH_STATUS.ACTIVE, currency: 'INR', revenue: 98000, expenses: 50000, studentsCount: 220, staffCount: 11,
    branchCode: 'PW03', gstNumber: '27ABCDE1234F1Z3', address: 'Powai, Mumbai', contactPhone: '+91 98765 65432', contactEmail: 'powai@example.com', maxCapacity: 320, currentOccupancy: 190, equipmentCount: 62,
    revenueItems: [{ id: 'e2372993-589e-4f1e-8ed7-2c0ae5efb635', label: 'Membership collections', amount: 70000, method: 'Card', date: '2026-09-18' }, { id: 'c53d11c0-c993-4315-9d9f-af8341c653ae', label: 'Store sales', amount: 14000, method: 'Cash', date: '2026-09-16' }],
    expenseItems: [{ id: '17f434b9-26ac-4ae3-af0e-b4602f3557c6', label: 'Payroll', amount: 29000, category: 'Payroll', date: '2026-09-15' }, { id: '3c3fa4c0-b2ed-457f-953d-994909ce6e70', label: 'Utilities', amount: 21000, category: 'Utilities', date: '2026-09-12' }],
    staffList: [{ id: '052126ee-e137-4378-b3fc-910fbc6cefc5', name: 'Dev Malhotra', role: 'Manager', shift: 'Morning', status: ADMIN_BRANCH_STAFF_STATUS.ACTIVE }],
    studentList: [{ id: '4db0c225-5d4b-4644-8360-775788413273', name: 'Rhea Kapoor', plan: 'Premium Monthly', status: ADMIN_BRANCH_STUDENT_STATUS.ACTIVE, joinDate: '2026-05-21' }],
  },
  {
    id: '11111111-1111-4111-8111-111111111104', name: 'Thane', location: 'Thane', status: BRANCH_STATUS.INACTIVE, currency: 'INR', revenue: 60000, expenses: 41000, studentsCount: 180, staffCount: 9,
    branchCode: 'TH04', gstNumber: '27ABCDE1234F1Z4', address: 'Thane West, Thane', contactPhone: '+91 98765 76543', contactEmail: 'thane@example.com', maxCapacity: 260, currentOccupancy: 0, equipmentCount: 48,
    revenueItems: [{ id: '639ad1cf-0659-40fc-b55c-e67d9be69900', label: 'Membership collections', amount: 43000, method: 'UPI', date: '2026-09-15' }],
    expenseItems: [{ id: '7a10a9b6-c7aa-44a7-bb0a-dcf86c3b11ef', label: 'Payroll', amount: 24000, category: 'Payroll', date: '2026-09-15' }, { id: '2a0a0bda-b34d-4437-8324-278b50c78288', label: 'Rent', amount: 17000, category: 'Rent', date: '2026-09-01' }],
    staffList: [{ id: '9d4cc445-d4c9-44ba-bca0-98a56fbf1a56', name: 'Nitin Shah', role: 'Caretaker', shift: 'Morning', status: ADMIN_BRANCH_STAFF_STATUS.ACTIVE }],
    studentList: [{ id: 'bef6aca7-0e61-4c8e-b3f6-9593f1472f09', name: 'Aditi Kulkarni', plan: 'Legacy Monthly', status: ADMIN_BRANCH_STUDENT_STATUS.EXPIRED, joinDate: '2025-07-01' }],
  },
];
