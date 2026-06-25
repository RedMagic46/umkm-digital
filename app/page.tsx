import React from 'react';
import Link from 'next/link';
import { getProducts, getCategories } from '@/app/actions/product';
import { Star, ShoppingCart, Eye, Sparkles } from 'lucide-react';
import AddToCartButton from '@/components/AddToCartButton';
import ProductImage from '@/components/ProductImage';

export const dynamic = 'force-dynamic';

interface PageProps {
  searchParams: Promise<{ search?: string; category?: string }>;
}

export default async function Home({ searchParams }: PageProps) {
  const resolvedSearchParams = await searchParams;
  const search = resolvedSearchParams.search || '';
  const category = resolvedSearchParams.category || 'Semua';

  const productsRes = await getProducts(search, category);
  const categoriesRes = await getCategories();

  const products = productsRes.success ? productsRes.products || [] : [];
  const categories = categoriesRes.success ? categoriesRes.categories || [] : [];

  return (
    <div className="flex flex-col gap-8 w-full animate-fade-in">
      {/* Hero Banner Section */}
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-emerald-600 to-teal-500 text-white p-8 md:p-12 shadow-lg">
        <div className="absolute right-0 bottom-0 opacity-10 transform translate-x-12 translate-y-12 select-none">
          <Sparkles className="h-64 w-64" />
        </div>
        <div className="relative max-w-lg space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="h-3.5 w-3.5" /> Produk Lokal Pilihan
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold leading-tight">
            Portal UMKM & Produk Lokal Terlengkap
          </h1>
          <p className="text-sm text-emerald-50 md:text-base leading-relaxed">
            Dukung pengusaha lokal dengan berbelanja produk kerajinan tangan, kuliner khas, dan pakaian tenun batik tulis berkualitas premium.
          </p>
          <div className="pt-2">
            <a
              href="#products"
              className="inline-flex items-center justify-center font-semibold bg-white text-emerald-700 hover:bg-emerald-50 text-xs md:text-sm px-6 py-2.5 rounded-full shadow transition"
            >
              Mulai Belanja
            </a>
          </div>
        </div>
      </div>

      {/* Category Tabs Section */}
      <div id="products" className="space-y-4">
        <h2 className="text-xl font-bold tracking-tight text-slate-800 dark:text-slate-200">
          Kategori Produk
        </h2>
        <div className="flex gap-2 overflow-x-auto pb-2 whitespace-nowrap scrollbar-thin">
          <Link
            href="/"
            className={`px-4 py-2 rounded-full text-xs font-semibold border transition ${
              category === 'Semua'
                ? 'bg-emerald-600 border-emerald-600 text-white shadow-md'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            Semua Produk
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/?category=${encodeURIComponent(cat.name)}`}
              className={`px-4 py-2 rounded-full text-xs font-semibold border transition ${
                category === cat.name
                  ? 'bg-emerald-600 border-emerald-600 text-white shadow-md'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              {cat.name}
            </Link>
          ))}
        </div>
      </div>

      {/* Product Grid Section */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-bold tracking-tight text-slate-800 dark:text-slate-200">
            {search ? `Hasil pencarian untuk "${search}"` : 'Jelajahi Produk Kami'}
          </h2>
          <span className="text-xs text-slate-400 font-medium">
            {products.length} produk ditemukan
          </span>
        </div>

        {products.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl space-y-3">
            <span className="text-4xl">🔎</span>
            <h3 className="font-bold text-slate-800 dark:text-slate-200">Produk Tidak Ditemukan</h3>
            <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
              Maaf, produk yang Anda cari tidak tersedia. Coba hapus filter atau cari kata kunci lain.
            </p>
            <Link
              href="/"
              className="text-xs bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 py-2 px-4 rounded-full font-semibold transition"
            >
              Hapus Pencarian
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {products.map((product) => {
              const mainImage = product.images?.[0]?.url || '/image/product_placeholder.jpg';
              return (
                <div
                  key={product.id}
                  className="premium-card flex flex-col h-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden group"
                >
                  {/* Product Image */}
                  <div className="relative aspect-square overflow-hidden bg-slate-100 dark:bg-slate-950">
                    <ProductImage
                      src={mainImage}
                      alt={product.name}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    {product.stock === 0 && (
                      <span className="absolute top-3 left-3 bg-rose-600 text-white text-[10px] font-extrabold uppercase px-2 py-1 rounded">
                        Stok Habis
                      </span>
                    )}
                  </div>

                  {/* Details */}
                  <div className="flex-1 p-4 flex flex-col justify-between space-y-3">
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                        {product.category?.name || 'Lain-lain'}
                      </span>
                      <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 line-clamp-2 min-h-[40px]">
                        {product.name}
                      </h3>
                      <div className="flex items-center gap-1.5 text-xs text-amber-500 font-bold">
                        <Star className="h-4.5 w-4.5 fill-current shrink-0" />
                        <span>{product.rating.toFixed(1)}</span>
                        <span className="text-slate-400 text-[10px] font-medium">
                          ({product.ulasanCount} ulasan)
                        </span>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="flex justify-between items-baseline">
                        <span className="text-base font-extrabold text-slate-900 dark:text-white">
                          Rp {product.price.toLocaleString('id-ID')}
                        </span>
                        {product.stock > 0 ? (
                          <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20 px-2 py-0.5 rounded">
                            Stok: {product.stock}
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-rose-500 bg-rose-50 dark:bg-rose-950/20 px-2 py-0.5 rounded">
                            Habis
                          </span>
                        )}
                      </div>

                      {/* Actions Buttons */}
                      <div className="flex gap-2 pt-1">
                        <Link
                          href={`/detail-produk/${product.id}`}
                          className="flex-1 inline-flex items-center justify-center gap-1 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 py-2 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 transition cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" /> Detail
                        </Link>
                        {product.stock > 0 ? (
                          <AddToCartButton productId={product.id} />
                        ) : (
                          <button
                            disabled
                            className="bg-slate-100 dark:bg-slate-800/50 text-slate-400 dark:text-slate-600 py-2 px-3.5 rounded-xl text-xs font-bold border border-transparent cursor-not-allowed"
                          >
                            <ShoppingCart className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
