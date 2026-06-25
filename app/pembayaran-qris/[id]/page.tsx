import React from 'react';
import Link from 'next/link';
import { getTransactionById } from '@/app/actions/transaction';
import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { QrCode, ArrowLeft, ShieldAlert, ArrowRight, Sparkles } from 'lucide-react';
import { Role } from '@prisma/client';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function PembayaranQrisPage({ params }: PageProps) {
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
        <Link href="/riwayat-transaksi" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-emerald-600 transition">
          <ArrowLeft className="h-4 w-4" /> Batal & Kembali
        </Link>
      </div>

      {/* Bill Box */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm text-center space-y-4">
        <div>
          <p className="text-xs text-slate-400">Total Pembayaran</p>
          <h2 className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
            Rp {tx.total.toLocaleString('id-ID')}
          </h2>
          <p className="text-[10px] text-slate-400 mt-1">Kode Transaksi: {tx.id}</p>
        </div>

        {/* QRIS Graphic Mock */}
        <div className="border border-slate-200 dark:border-slate-800 p-6 rounded-2xl bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center space-y-3">
          <div className="bg-white p-4 rounded-xl shadow-inner border border-slate-100 flex items-center justify-center relative select-none">
            {/* Mock QR image */}
            <QrCode className="h-48 w-48 text-slate-900" />
            <div className="absolute inset-0 flex items-center justify-center bg-white/5 opacity-0 hover:opacity-100 transition duration-200">
              <span className="text-[10px] bg-slate-950 text-white py-1 px-2.5 rounded font-bold">QRIS UMKM</span>
            </div>
          </div>
          <div className="inline-flex items-center gap-1 bg-emerald-100/50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 py-1 px-3 rounded text-[10px] font-bold uppercase tracking-wider">
            <Sparkles className="h-3.5 w-3.5" /> GPN / QRIS STANDAR
          </div>
        </div>

        {/* Scan instructions */}
        <div className="text-xs text-slate-500 dark:text-slate-400 text-left space-y-1.5 leading-relaxed">
          <p className="font-bold text-slate-800 dark:text-slate-200">Petunjuk Pembayaran:</p>
          <ol className="list-decimal pl-4 space-y-1">
            <li>Buka aplikasi mobile banking atau dompet digital Anda (GoPay, OVO, Dana, LinkAja, dll).</li>
            <li>Pilih menu **Scan QR** atau **Bayar**.</li>
            <li>Pindai/scan kode QRIS yang tertera di atas.</li>
            <li>Masukkan nominal pembayaran tepat sebesar **Rp {tx.total.toLocaleString('id-ID')}**.</li>
            <li>Selesaikan pembayaran dan simpan screenshot struk/bukti transfer Anda.</li>
          </ol>
        </div>

        {/* Timer alert */}
        <div className="flex gap-2 items-center bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/30 p-3.5 rounded-xl text-left text-xs text-amber-700 dark:text-amber-400 leading-normal">
          <ShieldAlert className="h-5 w-5 shrink-0" />
          <p>Selesaikan pembayaran dalam **24 jam**. Setelah itu, transaksi akan otomatis dibatalkan.</p>
        </div>

        {/* Action button to upload proof */}
        <div className="pt-2">
          <Link
            href={`/upload-bukti/${tx.id}`}
            className="w-full inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold py-3 rounded-2xl transition shadow-md cursor-pointer"
          >
            Unggah Bukti Transfer <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
