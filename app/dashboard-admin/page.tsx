import React from 'react';
import { getSession } from '@/lib/auth';
import { getAdminStats, getAdminUsers } from '@/app/actions/admin';
import { getCategories } from '@/app/actions/product';
import { getTransactions } from '@/app/actions/transaction';
import { Role } from '@prisma/client';
import { redirect } from 'next/navigation';
import AdminDashboardClient from '@/components/AdminDashboardClient';
import prisma from '@/lib/prisma';

export default async function AdminDashboardPage() {
  const session = await getSession();
  
  if (!session || session.role !== Role.ADMIN) {
    redirect('/login');
  }

  const statsRes = await getAdminStats();
  const usersRes = await getAdminUsers();
  const catRes = await getCategories();
  const txRes = await getTransactions();

  const stats = statsRes.success ? statsRes.stats : null;
  const users = usersRes.success ? usersRes.users || [] : [];
  const categories = catRes.success ? catRes.categories || [] : [];
  const transactions = txRes.success ? txRes.transactions || [] : [];

  // Fetch all products in the system
  const products = await prisma.product.findMany({
    include: {
      images: true,
      category: true,
      seller: true
    },
    orderBy: { createdAt: 'desc' }
  });

  // Filter transactions that are waiting for payment verification
  const pendingPayments = transactions.filter(
    tx => tx.paymentStatus === 'Menunggu Verifikasi' && tx.proofImage
  );

  return (
    <div className="w-full">
      <AdminDashboardClient
        stats={stats}
        users={users}
        categories={categories}
        pendingPayments={pendingPayments}
        transactions={transactions}
        products={products}
        currentUser={session}
      />
    </div>
  );
}
