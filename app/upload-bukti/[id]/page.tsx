import React from 'react';
import Link from 'next/link';
import { getTransactionById } from '@/app/actions/transaction';
import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import UploadProofClient from '@/components/UploadProofClient';
import { Role } from '@prisma/client';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function UploadBuktiPage({ params }: PageProps) {
  const session = await getSession();
  if (!session || session.role !== Role.CUSTOMER) {
    redirect('/login');
  }

  const resolvedParams = await params;
  const id = resolvedParams.id;

  const res = await getTransactionById(id);
  
  if (!res.success || !res.transaction) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
        <span className="text-4xl">⚠️</span>
        <h2 className="text-xl font-bold">Transaksi Tidak Ditemukan</h2>
        <p className="text-sm text-slate-400">Kode transaksi salah atau Anda tidak memiliki akses.</p>
        <Link href="/" className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold py-2 px-6 rounded-full transition">
          Kembali ke Katalog
        </Link>
      </div>
    );
  }

  const tx = res.transaction;

  if (tx.paymentStatus !== 'Pending') {
    redirect('/riwayat-transaksi');
  }

  return (
    <div className="max-w-md mx-auto space-y-6 animate-fade-in pb-12">
      {/* Header */}
      <div>
        <Link href={`/pembayaran-qris/${tx.id}`} className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-emerald-600 transition">
          <ArrowLeft className="h-4 w-4" /> Kembali ke QRIS
        </Link>
      </div>

      {/* Upload Bukti Client Form Component */}
      <UploadProofClient transactionId={tx.id} total={tx.total} />
    </div>
  );
}
