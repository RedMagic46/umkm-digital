'use client';

import React, { useState } from 'react';
import { ShoppingCart, Loader2 } from 'lucide-react';
import { addToCartAction } from '@/app/actions/cart';
import { useToast } from '@/components/Toast';
import { useRouter } from 'next/navigation';

export default function AddToCartButton({ productId }: { productId: string }) {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  const handleAddToCart = async () => {
    setLoading(true);
    try {
      const res = await addToCartAction(productId, 1);
      if (res.success) {
        toast(res.message || 'Barang ditambahkan ke keranjang.', 'success');
        router.refresh(); // Refresh layout to update Navbar cart count badge
      } else {
        toast(res.message || 'Gagal menambahkan barang.', 'error');
        if (res.message === 'Unauthorized') {
          router.push('/login');
        }
      }
    } catch {
      toast('Terjadi kesalahan jaringan.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleAddToCart}
      disabled={loading}
      className="inline-flex items-center justify-center bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-400 text-white py-2 px-3.5 rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <ShoppingCart className="h-3.5 w-3.5" />
      )}
    </button>
  );
}
