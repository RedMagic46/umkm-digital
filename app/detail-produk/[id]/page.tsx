import React from 'react';
import Link from 'next/link';
import { getProductById } from '@/app/actions/product';
import { getSession } from '@/lib/auth';
import { Star, ArrowLeft, Store, Calendar, ShieldCheck } from 'lucide-react';
import DetailProductClient from '@/components/DetailProductClient';
import { Role } from '@prisma/client';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function ProductDetailPage({ params }: PageProps) {
  const resolvedParams = await params;
  const id = resolvedParams.id;

  const res = await getProductById(id);
  const session = await getSession();

  if (!res.success || !res.product) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
        <span className="text-4xl">⚠️</span>
        <h2 className="text-xl font-bold">Produk Tidak Ditemukan</h2>
        <p className="text-sm text-slate-400">Produk yang Anda cari telah dihapus atau tidak pernah ada.</p>
        <Link href="/" className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold py-2 px-6 rounded-full transition">
          Kembali ke Home
        </Link>
      </div>
    );
  }

  const product = res.product;
  const isCustomer = session?.role === Role.CUSTOMER;
  const mainImage = product.images?.[0]?.url || '/image/product_placeholder.jpg';

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Back Button */}
      <div>
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-emerald-600 transition">
          <ArrowLeft className="h-4 w-4" /> Kembali ke Katalog
        </Link>
      </div>

      {/* Product Detail Layout Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
        {/* Left Column: Product Image */}
        <div className="aspect-square rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
          <img
            src={mainImage}
            alt={product.name}
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).src = '/image/product_placeholder.jpg';
            }}
          />
        </div>

        {/* Right Column: Specifications & Client Interactions */}
        <div className="flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="inline-flex px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 text-xs font-bold uppercase tracking-wider">
              {product.category?.name || 'Lain-lain'}
            </div>
            
            <h1 className="text-2xl lg:text-3xl font-extrabold text-slate-900 dark:text-white leading-tight">
              {product.name}
            </h1>

            {/* Ratings Summary */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 text-amber-500 font-bold text-sm">
                <Star className="h-5 w-5 fill-current shrink-0" />
                <span>{product.rating.toFixed(1)}</span>
              </div>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                {product.ulasanCount} Ulasan Terverifikasi
              </span>
            </div>

            {/* Price tag */}
            <div className="text-3xl font-extrabold text-slate-900 dark:text-white">
              Rp {product.price.toLocaleString('id-ID')}
            </div>

            {/* Description */}
            <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Deskripsi Produk</h3>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 whitespace-pre-line">
                {product.description || 'Tidak ada deskripsi produk.'}
              </p>
            </div>

            {/* Shop Details Info */}
            <div className="flex items-center gap-3 border-t border-slate-100 dark:border-slate-800 pt-4 bg-slate-50 dark:bg-slate-900/20 p-3 rounded-xl">
              <div className="h-9 w-9 rounded-full bg-emerald-100 dark:bg-emerald-950/30 flex items-center justify-center text-emerald-600 shrink-0">
                <Store className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  {product.seller?.shopName || 'Toko UMKM Lokal'}
                </p>
                <p className="text-[10px] text-slate-400 truncate max-w-xs">
                  {product.seller?.shopAddress || 'Alamat Toko Terdaftar'}
                </p>
              </div>
            </div>
          </div>

          {/* Quantity Selector, Add to Cart, Write Review Form (Client Component) */}
          <DetailProductClient
            productId={product.id}
            stock={product.stock}
            isCustomer={isCustomer}
          />
        </div>
      </div>

      {/* Reviews List Section */}
      <div className="space-y-6 border-t border-slate-200 dark:border-slate-800 pt-8">
        <h2 className="text-lg font-bold tracking-tight text-slate-800 dark:text-slate-200">
          Ulasan Produk ({product.reviews.length})
        </h2>

        {product.reviews.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl border border-slate-200 dark:border-slate-800 text-center">
            <p className="text-xs text-slate-400 leading-relaxed">Belum ada ulasan untuk produk ini. Jadilah yang pertama memberikan review!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {product.reviews.map((review) => (
              <div
                key={review.id}
                className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2.5 shadow-sm"
              >
                <div className="flex justify-between items-start gap-4">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200">@{review.author}</p>
                    <div className="flex gap-0.5 text-amber-400">
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`h-3.5 w-3.5 ${
                            idx < review.rating ? 'fill-current' : 'text-slate-200 dark:text-slate-800'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-[10px] text-slate-400 font-medium">
                    <Calendar className="h-3 w-3" />
                    <span>{new Date(review.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                  </div>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-350 leading-relaxed">
                  {review.content}
                </p>
                <div className="inline-flex items-center gap-1 text-[9px] font-bold text-emerald-600 uppercase tracking-wider">
                  <ShieldCheck className="h-3.5 w-3.5" /> Pembelian Terverifikasi
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
