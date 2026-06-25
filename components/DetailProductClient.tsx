'use client';

import React, { useState } from 'react';
import { ShoppingCart, Star, Send, Loader2, Plus, Minus } from 'lucide-react';
import { addToCartAction } from '@/app/actions/cart';
import { addProductReviewAction } from '@/app/actions/product';
import { useToast } from '@/components/Toast';
import { useRouter } from 'next/navigation';

interface DetailProductClientProps {
  productId: string;
  stock: number;
  isCustomer: boolean;
}

export default function DetailProductClient({ productId, stock, isCustomer }: DetailProductClientProps) {
  const router = useRouter();
  const { toast } = useToast();

  // Add to Cart States
  const [quantity, setQuantity] = useState(1);
  const [cartLoading, setCartLoading] = useState(false);

  // Review Form States
  const [rating, setRating] = useState(5);
  const [content, setContent] = useState('');
  const [reviewLoading, setReviewLoading] = useState(false);

  const incrementQty = () => {
    if (quantity < stock) setQuantity(prev => prev + 1);
  };

  const decrementQty = () => {
    if (quantity > 1) setQuantity(prev => prev - 1);
  };

  const handleAddToCart = async () => {
    if (!isCustomer) {
      toast('Silakan masuk sebagai pembeli untuk berbelanja.', 'error');
      router.push('/login');
      return;
    }

    setCartLoading(true);
    try {
      const res = await addToCartAction(productId, quantity);
      if (res.success) {
        toast(res.message || 'Barang ditambahkan ke keranjang.', 'success');
        router.refresh();
      } else {
        toast(res.message || 'Gagal menambahkan barang.', 'error');
      }
    } catch {
      toast('Gagal menghubungi server.', 'error');
    } finally {
      setCartLoading(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isCustomer) {
      toast('Silakan masuk sebagai pembeli untuk menulis ulasan.', 'error');
      router.push('/login');
      return;
    }

    if (!content.trim()) {
      toast('Isi ulasan Anda tidak boleh kosong.', 'error');
      return;
    }

    setReviewLoading(true);
    try {
      const res = await addProductReviewAction(productId, rating, content.trim());
      if (res.success) {
        toast('Ulasan Anda berhasil ditambahkan!', 'success');
        setContent('');
        setRating(5);
        router.refresh();
      } else {
        toast(res.message || 'Gagal menambahkan ulasan.', 'error');
      }
    } catch {
      toast('Gagal menghubungi server.', 'error');
    } finally {
      setReviewLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* 1. Add to Cart Block */}
      {stock > 0 ? (
        <div className="space-y-4 bg-slate-50 dark:bg-slate-900/50 p-6 rounded-2xl border border-slate-200 dark:border-slate-800">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Jumlah Pembelian</span>
            <div className="flex items-center gap-3">
              <button
                onClick={decrementQty}
                disabled={quantity <= 1 || cartLoading}
                className="h-8 w-8 rounded-full border border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="text-sm font-bold w-6 text-center">{quantity}</span>
              <button
                onClick={incrementQty}
                disabled={quantity >= stock || cartLoading}
                className="h-8 w-8 rounded-full border border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <button
            onClick={handleAddToCart}
            disabled={cartLoading}
            className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-400 text-white font-bold text-xs py-3 rounded-2xl transition shadow-md cursor-pointer"
          >
            {cartLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <ShoppingCart className="h-4 w-4" /> Masukkan Keranjang
              </>
            )}
          </button>
        </div>
      ) : (
        <div className="bg-rose-50 border border-rose-200 dark:bg-rose-950/20 dark:border-rose-900/30 p-4 rounded-2xl text-center">
          <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">Stok Produk Habis. Hubungi penjual untuk update stok.</p>
        </div>
      )}

      {/* 2. Write a Review Form */}
      {isCustomer && (
        <div className="space-y-4 border-t border-slate-200 dark:border-slate-800 pt-6">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">Tulis Ulasan Pembeli</h3>
          
          <form onSubmit={handleReviewSubmit} className="space-y-4">
            {/* Rating Star Selector */}
            <div className="space-y-1.5">
              <span className="text-xs text-slate-500 dark:text-slate-400 font-bold">Rating Produk</span>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-0.5 cursor-pointer text-amber-400 hover:scale-110 transition"
                  >
                    <Star
                      className={`h-6 w-6 ${
                        star <= rating ? 'fill-current' : 'text-slate-300 dark:text-slate-700'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Comment Box */}
            <div className="space-y-1.5">
              <span className="text-xs text-slate-500 dark:text-slate-400 font-bold">Ulasan Anda</span>
              <textarea
                value={content}
                onChange={e => setContent(e.target.value)}
                placeholder="Bagikan pengalaman Anda menggunakan produk ini..."
                rows={3}
                required
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-emerald-500 resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={reviewLoading || !content.trim()}
              className="inline-flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 disabled:bg-slate-650 text-white font-bold text-xs py-2 px-5 rounded-xl transition cursor-pointer"
            >
              {reviewLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" /> Kirim Ulasan
                </>
              )}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
