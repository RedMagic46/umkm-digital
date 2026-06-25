'use client';

import React, { useState } from 'react';
import { CreditCard, MapPin, Phone, Loader2, Sparkles, ArrowRight } from 'lucide-react';
import { createTransactionAction } from '@/app/actions/transaction';
import { useToast } from '@/components/Toast';
import { useRouter } from 'next/navigation';

interface CheckoutPageClientProps {
  initialCart: any;
  customerProfile: any;
}

export default function CheckoutPageClient({ initialCart, customerProfile }: CheckoutPageClientProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  // Prefill fields from customer profile
  const [formData, setFormData] = useState({
    shippingAddress: customerProfile?.address || '',
    postalCode: customerProfile?.postalCode || '',
    phone: customerProfile?.receiverPhone || customerProfile?.phone || '',
    paymentMethod: 'QRIS'
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.shippingAddress.trim() || !formData.postalCode.trim() || !formData.phone.trim()) {
      toast('Isi semua field pengiriman dengan benar.', 'error');
      return;
    }

    setLoading(true);
    const data = new FormData();
    data.append('shippingAddress', formData.shippingAddress.trim());
    data.append('postalCode', formData.postalCode.trim());
    data.append('phone', formData.phone.trim());
    data.append('paymentMethod', formData.paymentMethod);

    try {
      const res = await createTransactionAction(data);
      if (res.success) {
        toast('Pesanan berhasil dibuat! Silakan lakukan pembayaran.', 'success');
        router.push(`/pembayaran-qris/${res.transactionId}`);
        router.refresh();
      } else {
        toast(res.message || 'Gagal membuat pesanan.', 'error');
      }
    } catch {
      toast('Terjadi kesalahan jaringan.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const items = initialCart?.items || [];
  const subtotal = items.reduce((acc: number, curr: any) => acc + curr.product.price * curr.quantity, 0);
  const shippingFee = subtotal > 0 ? 15000 : 0;
  const serviceFee = subtotal > 0 ? 2000 : 0;
  const discount = subtotal >= 200000 ? 15000 : 0;
  const total = subtotal + shippingFee + serviceFee - discount;

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start animate-fade-in">
      
      {/* Shipping details (Left Side) */}
      <div className="lg:col-span-2 space-y-6">
        <h1 className="text-lg font-extrabold text-slate-800 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-3">Checkout Pesanan</h1>
        
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl space-y-5">
          <h3 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <MapPin className="h-4.5 w-4.5 text-emerald-600" /> Informasi Pengiriman
          </h3>

          <div className="space-y-4">
            {/* Shipping Address */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-500">Alamat Lengkap Pengiriman</label>
              <textarea
                name="shippingAddress"
                required
                value={formData.shippingAddress}
                onChange={handleInputChange}
                rows={3}
                placeholder="Masukkan alamat pengiriman lengkap..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-4 text-xs text-slate-800 dark:text-slate-250 focus:outline-none focus:border-emerald-500 resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Postal Code */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500">Kode Pos</label>
                <input
                  type="text"
                  name="postalCode"
                  required
                  value={formData.postalCode}
                  onChange={handleInputChange}
                  placeholder="Masukkan kode pos"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-4 text-xs text-slate-800 dark:text-slate-250 focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Receiver Phone */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500">Nomor Telepon Penerima</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                    <Phone className="h-4 w-4" />
                  </span>
                  <input
                    type="tel"
                    name="phone"
                    required
                    value={formData.phone}
                    onChange={handleInputChange}
                    placeholder="Contoh: 081234567890"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 pl-10 pr-4 text-xs text-slate-800 dark:text-slate-250 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Payment Method Selector */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl space-y-4">
          <h3 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <CreditCard className="h-4.5 w-4.5 text-emerald-600" /> Metode Pembayaran
          </h3>

          <div className="border border-emerald-500 bg-emerald-50/20 dark:bg-emerald-950/10 p-4 rounded-2xl flex items-center gap-3">
            <input
              type="radio"
              checked
              readOnly
              className="accent-emerald-600 h-4 w-4 cursor-pointer"
            />
            <div className="flex-1">
              <p className="text-xs font-bold text-slate-800 dark:text-white">QRIS (Otomatis & Terintegrasi)</p>
              <p className="text-[10px] text-slate-400">Scan QRIS dari aplikasi dompet digital Anda (Gopay, OVO, Dana, LinkAja) setelah checkout.</p>
            </div>
            <span className="bg-emerald-100 text-emerald-700 text-[9px] font-bold px-2 py-0.5 rounded">Rekomendasi</span>
          </div>
        </div>

      </div>

      {/* Summary Pane (Right Side) */}
      <div className="lg:col-span-1 space-y-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Pesanan Anda</h3>

          {/* List items mini */}
          <div className="divide-y divide-slate-100 dark:divide-slate-850 max-h-48 overflow-y-auto pr-1">
            {items.map((item: any) => (
              <div key={item.id} className="py-2.5 flex justify-between items-center gap-2 text-xs">
                <div className="overflow-hidden">
                  <p className="font-bold text-slate-800 dark:text-slate-200 truncate">{item.product.name}</p>
                  <p className="text-[10px] text-slate-400">{item.quantity} x Rp {item.product.price.toLocaleString('id-ID')}</p>
                </div>
                <span className="font-semibold shrink-0">Rp {(item.product.price * item.quantity).toLocaleString('id-ID')}</span>
              </div>
            ))}
          </div>

          <div className="space-y-2 border-t border-b border-slate-100 dark:border-slate-800 py-4 text-xs">
            <div className="flex justify-between text-slate-500">
              <span>Subtotal</span>
              <span className="font-semibold">Rp {subtotal.toLocaleString('id-ID')}</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>Ongkos Kirim</span>
              <span className="font-semibold">Rp {shippingFee.toLocaleString('id-ID')}</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>Biaya Layanan</span>
              <span className="font-semibold">Rp {serviceFee.toLocaleString('id-ID')}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-semibold">
                <span className="flex items-center gap-1"><Sparkles className="h-3.5 w-3.5" /> Bebas Ongkir</span>
                <span>- Rp {discount.toLocaleString('id-ID')}</span>
              </div>
            )}
          </div>

          <div className="flex justify-between items-baseline py-1">
            <span className="text-xs font-bold text-slate-800 dark:text-white">Total Pembayaran</span>
            <span className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
              Rp {total.toLocaleString('id-ID')}
            </span>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-400 text-white text-xs font-bold py-3 rounded-2xl transition shadow-md cursor-pointer"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                Buat Pesanan & Bayar <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </div>

    </form>
  );
}
