'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Calendar, MapPin, CreditCard, CheckCircle2, XCircle, ArrowRight, Loader2 } from 'lucide-react';
import { updateTransactionStatusAction } from '@/app/actions/transaction';
import { useToast } from '@/components/Toast';
import { useRouter } from 'next/navigation';
import ConfirmModal from '@/components/ConfirmModal';

interface OrderHistoryClientProps {
  initialTransactions: any[];
}

export default function OrderHistoryClient({ initialTransactions }: OrderHistoryClientProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [transactions, setTransactions] = useState(initialTransactions);
  const [loadingMap, setLoadingMap] = useState<{ [key: string]: boolean }>({});
  const [confirmData, setConfirmData] = useState<{
    isOpen: boolean;
    txId: string;
    nextStatus: string;
  }>({
    isOpen: false,
    txId: '',
    nextStatus: ''
  });

  const triggerUpdateStatus = (txId: string, nextStatus: string) => {
    setConfirmData({
      isOpen: true,
      txId,
      nextStatus
    });
  };

  const executeUpdateStatus = async () => {
    const { txId, nextStatus } = confirmData;
    setConfirmData(prev => ({ ...prev, isOpen: false }));

    setLoadingMap(prev => ({ ...prev, [txId]: true }));
    try {
      const res = await updateTransactionStatusAction(txId, nextStatus);
      if (res.success) {
        toast(res.message || 'Status pesanan diperbarui.', 'success');
        setTransactions(prev =>
          prev.map(t => (t.id === txId ? { ...t, paymentStatus: nextStatus } : t))
        );
        router.refresh();
      } else {
        toast(res.message || 'Gagal memperbarui status.', 'error');
      }
    } catch {
      toast('Terjadi kesalahan.', 'error');
    } finally {
      setLoadingMap(prev => ({ ...prev, [txId]: false }));
    }
  };

  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl space-y-4">
        <span className="text-5xl">📄</span>
        <h2 className="text-lg font-bold text-slate-800 dark:text-white">Belum Ada Transaksi</h2>
        <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
          Anda belum pernah melakukan pembelian produk di portal UMKM Digital.
        </p>
        <Link
          href="/"
          className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold py-2.5 px-6 rounded-full transition shadow-md cursor-pointer"
        >
          Belanja Sekarang
        </Link>
      </div>
    );
  }

  const getStatusBadge = (status: string) => {
    const classes: { [key: string]: string } = {
      'Pending': 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/40 dark:text-slate-350 dark:border-slate-800',
      'Menunggu Verifikasi': 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/30',
      'Diproses': 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900/30',
      'Dikirim': 'bg-violet-50 text-violet-750 border-violet-200 dark:bg-violet-950/20 dark:text-violet-400 dark:border-violet-900/30',
      'Selesai': 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/30',
      'Dibatalkan': 'bg-rose-50 text-rose-600 border-rose-250 dark:bg-rose-950/20 dark:text-rose-450 dark:border-rose-900/30'
    };

    return (
      <span className={`text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full border ${classes[status] || classes['Pending']}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-fade-in">
      <h1 className="text-lg font-extrabold text-slate-800 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-3">Riwayat Transaksi Pembelian</h1>

      <div className="space-y-6">
        {transactions.map(tx => {
          const isLoading = loadingMap[tx.id] || false;
          return (
            <div
              key={tx.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm"
            >
              {/* Card Header */}
              <div className="bg-slate-50 dark:bg-slate-950 p-4 border-b border-slate-100 dark:border-slate-850 flex flex-wrap justify-between items-center gap-3">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span className="font-bold text-slate-800 dark:text-slate-200">{tx.id}</span>
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {new Date(tx.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                  <span className="flex items-center gap-1">
                    <CreditCard className="h-3.5 w-3.5" />
                    {tx.paymentMethod}
                  </span>
                </div>
                <div>
                  {getStatusBadge(tx.paymentStatus)}
                </div>
              </div>

              {/* Card Body */}
              <div className="p-5 space-y-4">
                
                {/* Items Purchased */}
                <div className="space-y-3">
                  {tx.items.map((item: any) => (
                    <div key={item.id} className="flex gap-4 items-center text-xs">
                      <img
                        src={item.product?.images?.[0]?.url || '/image/product_placeholder.jpg'}
                        alt={item.product?.name || 'Produk'}
                        className="h-10 w-10 rounded-lg object-cover bg-slate-100 shrink-0"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = '/image/product_placeholder.jpg';
                        }}
                      />
                      <div className="flex-1 overflow-hidden">
                        <p className="font-bold text-slate-800 dark:text-white truncate">{item.product?.name || 'Produk UMKM'}</p>
                        <p className="text-[10px] text-slate-400">Jumlah: {item.quantity} x Rp {item.price.toLocaleString('id-ID')}</p>
                      </div>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        Rp {(item.price * item.quantity).toLocaleString('id-ID')}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Info and Address */}
                <div className="border-t border-slate-100 dark:border-slate-800 pt-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-xs">
                  <div className="flex items-start gap-1.5 text-slate-500 dark:text-slate-400">
                    <MapPin className="h-4 w-4 shrink-0 text-slate-400 mt-0.5" />
                    <div>
                      <p className="font-semibold text-slate-800 dark:text-slate-250">Alamat Pengiriman:</p>
                      <p className="text-[11px] leading-relaxed max-w-sm">{tx.shippingAddress}, {tx.postalCode}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[10px] text-slate-400 uppercase font-bold">Total Pembayaran</p>
                    <p className="text-base font-extrabold text-emerald-600 dark:text-emerald-400">Rp {tx.total.toLocaleString('id-ID')}</p>
                  </div>
                </div>

                {/* Interactive Status Actions */}
                {/* 1. Pending (Action: Pay now OR Cancel) */}
                {tx.paymentStatus === 'Pending' && (
                  <div className="border-t border-slate-100 dark:border-slate-850 pt-4 flex justify-end gap-2">
                    <button
                      onClick={() => triggerUpdateStatus(tx.id, 'Dibatalkan')}
                      disabled={isLoading}
                      className="inline-flex items-center gap-1 text-[11px] font-bold border border-rose-250 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 py-2 px-4 rounded-xl cursor-pointer"
                    >
                      {isLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <XCircle className="h-3.5 w-3.5" />}
                      Batalkan Pesanan
                    </button>
                    <Link
                      href={`/pembayaran-qris/${tx.id}`}
                      className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-emerald-600 hover:bg-emerald-500 text-white py-2 px-5 rounded-xl transition shadow-md cursor-pointer"
                    >
                      Bayar Sekarang <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                )}

                {/* 2. Shipped (Action: Complete order) */}
                {tx.paymentStatus === 'Dikirim' && (
                  <div className="border-t border-slate-100 dark:border-slate-850 pt-4 flex justify-end">
                    <button
                      onClick={() => triggerUpdateStatus(tx.id, 'Selesai')}
                      disabled={isLoading}
                      className="inline-flex items-center gap-1 text-[11px] font-bold bg-emerald-650 hover:bg-emerald-600 text-white py-2 px-5 rounded-xl cursor-pointer"
                    >
                      {isLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                      Selesaikan Pesanan (Diterima)
                    </button>
                  </div>
                )}

              </div>
            </div>
          );
        })}
      </div>

      {/* Confirm Action Modal */}
      <ConfirmModal
        isOpen={confirmData.isOpen}
        title={confirmData.nextStatus === 'Dibatalkan' ? 'Batalkan Pesanan' : 'Selesaikan Pesanan'}
        message={
          confirmData.nextStatus === 'Dibatalkan'
            ? 'Apakah Anda yakin ingin membatalkan pesanan ini?'
            : 'Apakah Anda yakin ingin menyelesaikan pesanan ini? Tindakan ini menandakan barang telah diterima.'
        }
        confirmText={confirmData.nextStatus === 'Dibatalkan' ? 'Ya, Batalkan' : 'Ya, Selesai'}
        cancelText="Kembali"
        type={confirmData.nextStatus === 'Dibatalkan' ? 'danger' : 'info'}
        onConfirm={executeUpdateStatus}
        onCancel={() => setConfirmData(prev => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}
