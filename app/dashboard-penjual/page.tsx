import React from 'react';
import { getSession } from '@/lib/auth';
import { getUserProfile } from '@/app/actions/auth';
import { getCategories, getSellerProducts } from '@/app/actions/product';
import { getTransactions } from '@/app/actions/transaction';
import { Role } from '@prisma/client';
import { redirect } from 'next/navigation';
import SellerDashboardClient from '@/components/SellerDashboardClient';

export default async function SellerDashboardPage() {
  const session = await getSession();
  
  if (!session || session.role !== Role.SELLER) {
    redirect('/login');
  }

  const profile = await getUserProfile();
  const catRes = await getCategories();
  const prodRes = await getSellerProducts();
  const txRes = await getTransactions();

  const categories = catRes.success ? catRes.categories || [] : [];
  const products = prodRes.success ? prodRes.products || [] : [];
  const transactions = txRes.success ? txRes.transactions || [] : [];

  return (
    <div className="w-full">
      <SellerDashboardClient
        initialProfile={profile}
        categories={categories}
        products={products}
        transactions={transactions}
      />
    </div>
  );
}
