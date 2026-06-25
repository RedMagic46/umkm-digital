import React from 'react';
import Link from 'next/link';
import { getSession } from '@/lib/auth';
import { getUserProfile } from '@/app/actions/auth';
import { getTransactions } from '@/app/actions/transaction';
import { getNotifications } from '@/app/actions/notification';
import { getProducts } from '@/app/actions/product';
import { Role } from '@prisma/client';
import { redirect } from 'next/navigation';
import CustomerDashboardClient from '@/components/CustomerDashboardClient';

export default async function CustomerDashboardPage() {
  const session = await getSession();
  
  if (!session || session.role !== Role.CUSTOMER) {
    redirect('/login');
  }

  const profile = await getUserProfile();
  const txRes = await getTransactions();
  const notifRes = await getNotifications();
  const prodRes = await getProducts();

  const transactions = txRes.success ? txRes.transactions || [] : [];
  const notifications = notifRes.success ? notifRes.notifications || [] : [];
  const products = prodRes.success ? prodRes.products || [] : [];

  // Active orders (everything except Selesai and Dibatalkan)
  const activeOrders = transactions.filter(
    tx => tx.paymentStatus !== 'Selesai' && tx.paymentStatus !== 'Dibatalkan'
  );

  // Recommendations: slice top 4 products
  const recommendations = products.slice(0, 4);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcome Banner */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Dashboard Pembeli</span>
          <h1 className="text-xl font-bold text-slate-800 dark:text-white">
            Selamat Datang, @{session.username}!
          </h1>
          <p className="text-xs text-slate-400">Kelola pesanan, riwayat pembelian, dan profil Anda di sini.</p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/keranjang"
            className="text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 px-4 rounded-xl transition cursor-pointer"
          >
            Keranjang Belanja
          </Link>
          <Link
            href="/riwayat-transaksi"
            className="text-xs bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 font-bold py-2 px-4 rounded-xl transition cursor-pointer"
          >
            Riwayat Transaksi
          </Link>
        </div>
      </div>

      {/* Main Tabs (Overview vs Profile) inside Client component */}
      <CustomerDashboardClient
        initialProfile={profile}
        transactions={transactions}
        activeOrders={activeOrders}
        notifications={notifications}
        recommendations={recommendations}
      />
    </div>
  );
}
