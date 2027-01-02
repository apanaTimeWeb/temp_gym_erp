import type { Metadata } from 'next';

import MemberPaymentsHistoryMain from '@/app/frontend_member/member_payments/payments_history/components/MemberPaymentsHistoryMain';

export const metadata: Metadata = {
  title: 'Payments & Receipts | GymSmart 360 ERP',
  description: 'Review your membership payment history and receipts.',
};

export default function MemberPaymentsPage() {
  return <MemberPaymentsHistoryMain />;
}
