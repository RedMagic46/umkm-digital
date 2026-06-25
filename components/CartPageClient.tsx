'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Trash2, Plus, Minus, ArrowRight, Loader2, Sparkles } from 'lucide-react';
import { updateCartItemQuantity, deleteCartItemAction, clearCartAction } from '@/app/actions/cart';
import { useToast } from '@/components/Toast';
import { useRouter } from 'next/navigation';

interface CartPageClientProps {
  initialCart: any;
}

export default function CartPageClient({ initialCart }: CartPageClientProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [cart, setCart] = useState(initialCart);
  const [loadingMap, setLoadingMap] = useState<{ [key: string]: boolean }>({});
  const [clearLoading, setClearLoading] = useState(false);

  const items = cart?.items || [];

  const handleUpdateQty = async (itemId: string, currentQty: number, change: number, stock: number) => {
    const targetQty = currentQty + change;
    if (targetQty <= 0) {
      await handleDeleteItem(itemId);
      return;
    }

    if (targetQty > stock) {
      toast(`Stok tidak mencukupi. Stok maksimal: ${stock}`, 'error');
      return;
    }

    setLoadingMap(prev => ({ ...prev, [itemId]: true }));
    try {
      const res = await updateCartItemQuantity(itemId, targetQty);
      if (res.success) {
        toast('Jumlah barang diperbarui.', 'success');
        // Refresh local state by fetching cart again or updating state directly
        // Direct state mapping is faster
        setCart((prev: any) => {
          const updatedItems = prev.items.map((item: any) => {
            if (item.id === itemId) {
              return { ...item, quantity: targetQty };
            }
            return item;
          });
          return { ...prev, items: updatedItems };
        });
        router.refresh(); // Sync layout Navbar
      } else {
        toast(res.message || 'Gagal mengubah jumlah.', 'error');
      }
    } catch {
      toast('Terjadi kesalahan jaringan.', 'error');
    } finally {
      setLoadingMap(prev => ({ ...prev, [itemId]: false }));
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    setLoadingMap(prev => ({ ...prev, [itemId]: true }));
    try {
      const res = await deleteCartItemAction(itemId);
      if (res.success) {
        toast('Barang dihapus dari keranjang.', 'success');
        setCart((prev: any) => {
          const updatedItems = prev.items.filter((item: any) => item.id !== itemId);
          return { ...prev, items: updatedItems };
        });
        router.refresh();
      } else {
        toast(res.message || 'Gagal menghapus barang.', 'error');
      }
    } catch {
      toast('Terjadi kesalahan jaringan.', 'error');
    } finally {
      setLoadingMap(prev => ({ ...prev, [itemId]: false }));
    }
  };

  const handleClearCart = async () => {
    setClearLoading(true);
    try {
      const res = await clearCartAction();
      if (res.success) {
        toast('Keranjang belanja dikosongkan.', 'success');
        setCart((prev: any) => ({ ...prev, items: [] }));
        router.refresh();
      } else {
        toast(res.message || 'Gagal mengosongkan keranjang.', 'error');
      }
    } catch {
      toast('Terjadi kesalahan.', 'error');
    } finally {
      setClearLoading(false);
    }
  };

  // Calculations
  const subtotal = items.reduce((acc: number, curr: any) => acc + curr.product.price * curr.quantity, 0);
  const shippingFee = subtotal > 0 ? 15000 : 0;
  const serviceFee = subtotal > 0 ? 2000 : 0;
  const discount = subtotal >= 200000 ? 15000 : 0; // Free shipping if subtotal >= Rp 200.000
  const total = subtotal + shippingFee + serviceFee - discount;

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl space-y-4">
        <span className="text-5xl">🛒</span>
        <h2 className="text-lg font-bold text-slate-800 dark:text-white">Keranjang Belanja Kosong</h2>
        <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
          Belum ada produk di keranjang Anda. Jelajahi katalog kami untuk menemukan produk UMKM lokal favorit Anda.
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

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
      
      {/* Items List (Left Side) */}
      <div className="lg:col-span-2 space-y-4">
        <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
          <h1 className="text-lg font-extrabold text-slate-800 dark:text-white">Keranjang Belanja</h1>
          <button
            onClick={handleClearCart}
            disabled={clearLoading}
            className="text-[10px] font-bold text-rose-600 hover:text-rose-500 disabled:opacity-50 flex items-center gap-1 cursor-pointer"
          >
            {clearLoading ? 'Mengosongkan...' : 'Kosongkan Keranjang'}
          </button>
        </div>

        <div className="space-y-4">
          {items.map((item: any) => {
            const product = item.product;
            const mainImage = product.images?.[0]?.url || '/image/product_placeholder.jpg';
            const itemLoading = loadingMap[item.id] || false;

            return (
              <div
                key={item.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl flex gap-4 items-center relative"
              >
                {/* Product Thumbnail */}
                <img
                  src={mainImage}
                  alt={product.name}
                  className="h-16 w-16 rounded-xl object-cover bg-slate-100 shrink-0"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/image/product_placeholder.jpg';
                  }}
                />

                {/* Details */}
                <div className="flex-1 space-y-1">
                  <span className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                    {product.category?.name || 'Lain-lain'}
                  </span>
                  <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 line-clamp-1">
                    {product.name}
                  </h3>
                  <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                    Rp {product.price.toLocaleString('id-ID')}
                  </p>
                </div>

                {/* Actions & Adjuster */}
                <div className="flex items-center gap-4">
                  {/* Quantity Adjuster */}
                  <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-lg p-1 gap-2 bg-slate-50 dark:bg-slate-950">
                    <button
                      onClick={() => handleUpdateQty(item.id, item.quantity, -1, product.stock)}
                      disabled={itemLoading}
                      className="h-6 w-6 rounded hover:bg-slate-200 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500 disabled:opacity-30 cursor-pointer"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="text-xs font-bold w-4 text-center">{item.quantity}</span>
                    <button
                      onClick={() => handleUpdateQty(item.id, item.quantity, 1, product.stock)}
                      disabled={itemLoading || item.quantity >= product.stock}
                      className="h-6 w-6 rounded hover:bg-slate-200 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500 disabled:opacity-30 cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>

                  {/* Delete Button */}
                  <button
                    onClick={() => handleDeleteItem(item.id)}
                    disabled={itemLoading}
                    className="p-2 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/20 text-slate-400 hover:text-rose-500 transition cursor-pointer"
                  >
                    {itemLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Summary Pane (Right Side) */}
      <div className="lg:col-span-1 space-y-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Ringkasan Belanja</h3>

          <div className="space-y-2 border-b border-slate-100 dark:border-slate-800 pb-4 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Total Harga ({items.reduce((a: number, c: any) => a + c.quantity, 0)} barang)</span>
              <span className="font-semibold">Rp {subtotal.toLocaleString('id-ID')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Ongkos Kirim (Flat)</span>
              <span className="font-semibold">Rp {shippingFee.toLocaleString('id-ID')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Biaya Layanan</span>
              <span className="font-semibold">Rp {serviceFee.toLocaleString('id-ID')}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-semibold bg-emerald-50 dark:bg-emerald-950/20 p-2 rounded-lg">
                <span className="flex items-center gap-1"><Sparkles className="h-3.5 w-3.5" /> Gratis Ongkir</span>
                <span>- Rp {discount.toLocaleString('id-ID')}</span>
              </div>
            )}
          </div>

          <div className="flex justify-between items-baseline py-1">
            <span className="text-xs font-bold text-slate-800 dark:text-white">Total Tagihan</span>
            <span className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
              Rp {total.toLocaleString('id-ID')}
            </span>
          </div>

          {subtotal < 200000 && (
            <p className="text-[10px] text-slate-400 leading-relaxed text-center">
              Tambah belanja Rp {(200000 - subtotal).toLocaleString('id-ID')} lagi untuk mendapatkan **Gratis Ongkos Kirim**!
            </p>
          )}

          <Link
            href="/checkout"
            className="w-full inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold py-3 rounded-2xl transition shadow-md cursor-pointer"
          >
            Lanjut ke Checkout <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

    </div>
  );
}
