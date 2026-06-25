import React from 'react';
import { getTransactions } from '@/app/actions/transaction';
import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import OrderHistoryClient from '@/components/OrderHistoryClient';
import { Role } from '@prisma/client';

export default async function OrderHistoryPage() {
  const session = await getSession();
  
  if (!session || session.role !== Role.CUSTOMER) {
    redirect('/login');
  }

  const res = await getTransactions();
  const transactions = res.success ? res.transactions || [] : [];

  return (
    <div className="w-full">
      <OrderHistoryClient initialTransactions={transactions} />
    </div>
  );
}
