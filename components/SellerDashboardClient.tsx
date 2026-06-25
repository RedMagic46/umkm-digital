'use client';

import React, { useState, useRef } from 'react';
import { Store, Package, ShoppingBag, DollarSign, Plus, Edit, Trash2, ArrowRight, Sparkles, Upload, FileEdit } from 'lucide-react';
import { createProductAction, updateProductAction, deleteProductAction } from '@/app/actions/product';
import { updateTransactionStatusAction } from '@/app/actions/transaction';
import { updateProfileAction } from '@/app/actions/auth';
import { useToast } from '@/components/Toast';
import { useRouter } from 'next/navigation';
import ConfirmModal from '@/components/ConfirmModal';

interface SellerDashboardClientProps {
  initialProfile: any;
  categories: any[];
  products: any[];
  transactions: any[];
}

export default function SellerDashboardClient({
  initialProfile,
  categories,
  products,
  transactions
}: SellerDashboardClientProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<'ringkasan' | 'produk' | 'stok' | 'pesanan' | 'profil-toko'>('ringkasan');
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Shop Profile States
  const sellerProfile = initialProfile?.sellerProfile || {};
  const [shopForm, setShopForm] = useState({
    shopName: sellerProfile.shopName || '',
    shopDescription: sellerProfile.shopDescription || '',
    shopAddress: sellerProfile.shopAddress || ''
  });

  // Product CRUD States
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any | null>(null);
  const [productToDelete, setProductToDelete] = useState<string | null>(null);
  const [productForm, setProductForm] = useState({
    name: '',
    description: '',
    price: '',
    stock: '',
    categoryId: categories[0]?.id || '',
    imageUrl: ''
  });

  // Quick Stock Edit Map
  const [stockChanges, setStockChanges] = useState<{ [key: string]: number }>({});

  const handleShopInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setShopForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleProductInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setProductForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleProductFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      toast('File gambar maksimal 2MB.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setProductForm(prev => ({ ...prev, imageUrl: reader.result as string }));
    };
    reader.readAsDataURL(file);
  };

  const handleShopSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const data = new FormData();
    data.append('shopName', shopForm.shopName);
    data.append('shopDescription', shopForm.shopDescription);
    data.append('shopAddress', shopForm.shopAddress);

    try {
      const res = await updateProfileAction(data);
      if (res.success) {
        toast('Profil toko berhasil disimpan!', 'success');
        router.refresh();
      } else {
        toast(res.message || 'Gagal menyimpan profil toko.', 'error');
      }
    } catch {
      toast('Terjadi kesalahan.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAddProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const data = new FormData();
    data.append('name', productForm.name);
    data.append('description', productForm.description);
    data.append('price', productForm.price);
    data.append('stock', productForm.stock);
    data.append('categoryId', productForm.categoryId);
    data.append('imageUrl', productForm.imageUrl);

    try {
      const res = await createProductAction(data);
      if (res.success) {
        toast('Produk berhasil ditambahkan!', 'success');
        setIsAddOpen(false);
        setProductForm({
          name: '',
          description: '',
          price: '',
          stock: '',
          categoryId: categories[0]?.id || '',
          imageUrl: ''
        });
        router.refresh();
      } else {
        toast(res.message || 'Gagal menambahkan produk.', 'error');
      }
    } catch {
      toast('Terjadi kesalahan.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleEditProductClick = (prod: any) => {
    setEditingProduct(prod);
    setProductForm({
      name: prod.name,
      description: prod.description || '',
      price: prod.price.toString(),
      stock: prod.stock.toString(),
      categoryId: prod.categoryId,
      imageUrl: prod.images?.[0]?.url || ''
    });
  };

  const handleUpdateProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setLoading(true);

    const data = new FormData();
    data.append('id', editingProduct.id);
    data.append('name', productForm.name);
    data.append('description', productForm.description);
    data.append('price', productForm.price);
    data.append('stock', productForm.stock);
    data.append('categoryId', productForm.categoryId);
    // If the image is a base64 string, upload it. If it is already a url and didn't change, we skip.
    if (productForm.imageUrl.startsWith('data:')) {
      data.append('imageUrl', productForm.imageUrl);
    }

    try {
      const res = await updateProductAction(data);
      if (res.success) {
        toast('Produk berhasil diperbarui!', 'success');
        setEditingProduct(null);
        router.refresh();
      } else {
        toast(res.message || 'Gagal memperbarui produk.', 'error');
      }
    } catch {
      toast('Terjadi kesalahan.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    setProductToDelete(id);
  };

  const executeDeleteProduct = async () => {
    if (!productToDelete) return;
    const id = productToDelete;
    setProductToDelete(null);
    setLoading(true);
    try {
      const res = await deleteProductAction(id);
      if (res.success) {
        toast('Produk berhasil dihapus.', 'success');
        router.refresh();
      } else {
        toast(res.message || 'Gagal menghapus produk.', 'error');
      }
    } catch {
      toast('Terjadi kesalahan.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickStockSave = async (prodId: string) => {
    const updatedStock = stockChanges[prodId];
    if (updatedStock === undefined || updatedStock < 0) return;

    const prod = products.find(p => p.id === prodId);
    if (!prod) return;

    setLoading(true);
    const data = new FormData();
    data.append('id', prodId);
    data.append('name', prod.name);
    data.append('price', prod.price.toString());
    data.append('stock', updatedStock.toString());
    data.append('categoryId', prod.categoryId);

    try {
      const res = await updateProductAction(data);
      if (res.success) {
        toast('Stok produk berhasil diperbarui.', 'success');
        setStockChanges(prev => {
          const next = { ...prev };
          delete next[prodId];
          return next;
        });
        router.refresh();
      } else {
        toast(res.message || 'Gagal memperbarui stok.', 'error');
      }
    } catch {
      toast('Terjadi kesalahan.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleShipOrder = async (txId: string) => {
    setLoading(true);
    try {
      const res = await updateTransactionStatusAction(txId, 'Dikirim');
      if (res.success) {
        toast('Pesanan dikirim! Kurir sedang mengambil barang.', 'success');
        router.refresh();
      } else {
        toast(res.message || 'Gagal mengirim barang.', 'error');
      }
    } catch {
      toast('Terjadi kesalahan.', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Earning sum (only Selesai, Dikirim, Diproses counts)
  const earnings = transactions
    .filter(tx => ['Diproses', 'Dikirim', 'Selesai'].includes(tx.paymentStatus))
    .reduce((acc, curr) => {
      // Sum only seller products in this transaction
      const sellerSubtotal = curr.items.reduce((sAcc: number, item: any) => sAcc + (item.price * item.quantity), 0);
      return acc + sellerSubtotal;
    }, 0);

  const lowStockList = products.filter(p => p.stock <= 3);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 animate-fade-in pb-12">
      {/* Header Banner Block (Full width) */}
      <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Dashboard Penjual</span>
          <h1 className="text-xl font-bold text-slate-800 dark:text-white">
            {sellerProfile.shopName || 'Toko UMKM Anda'}
          </h1>
          <p className="text-xs text-slate-400">Atur produk, periksa stok, dan proses pesanan masuk dari pembeli.</p>
        </div>
        <button
          onClick={() => {
            setEditingProduct(null);
            setIsAddOpen(true);
            setActiveTab('produk');
          }}
          className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2.5 px-4 rounded-xl shadow transition cursor-pointer"
        >
          <Plus className="h-4.5 w-4.5" /> Tambah Produk
        </button>
      </div>

      {/* Tabs Menu Column */}
      <div className="lg:col-span-1 flex flex-col gap-2">
        <button
          onClick={() => setActiveTab('ringkasan')}
          className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl text-xs font-bold text-left cursor-pointer transition ${
            activeTab === 'ringkasan' ? 'bg-emerald-600 text-white shadow-md' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-650 dark:text-slate-350 hover:bg-slate-50'
          }`}
        >
          <Sparkles className="h-4.5 w-4.5" /> Ringkasan Toko
        </button>
        <button
          onClick={() => setActiveTab('produk')}
          className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl text-xs font-bold text-left cursor-pointer transition ${
            activeTab === 'produk' ? 'bg-emerald-600 text-white shadow-md' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-650 dark:text-slate-350 hover:bg-slate-50'
          }`}
        >
          <Package className="h-4.5 w-4.5" /> Kelola Katalog Produk
        </button>
        <button
          onClick={() => setActiveTab('stok')}
          className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl text-xs font-bold text-left cursor-pointer transition ${
            activeTab === 'stok' ? 'bg-emerald-600 text-white shadow-md' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-650 dark:text-slate-350 hover:bg-slate-50'
          }`}
        >
          <FileEdit className="h-4.5 w-4.5" /> Kelola Stok Cepat
        </button>
        <button
          onClick={() => setActiveTab('pesanan')}
          className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl text-xs font-bold text-left cursor-pointer transition ${
            activeTab === 'pesanan' ? 'bg-emerald-600 text-white shadow-md' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-650 dark:text-slate-350 hover:bg-slate-50'
          }`}
        >
          <ShoppingBag className="h-4.5 w-4.5" /> Pesanan Pembeli Masuk
        </button>
        <button
          onClick={() => setActiveTab('profil-toko')}
          className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl text-xs font-bold text-left cursor-pointer transition ${
            activeTab === 'profil-toko' ? 'bg-emerald-600 text-white shadow-md' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-650 dark:text-slate-350 hover:bg-slate-50'
          }`}
        >
          <Store className="h-4.5 w-4.5" /> Profil & Detail Toko
        </button>
      </div>

      {/* Main Tab Panel Display */}
      <div className="lg:col-span-3 space-y-6">
        
        {/* TAB 1: RINGKASAN */}
        {activeTab === 'ringkasan' && (
          <div className="space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl flex items-center gap-4">
                <div className="h-10 w-10 rounded-full bg-emerald-100 dark:bg-emerald-950/30 text-emerald-600 flex items-center justify-center shrink-0">
                  <DollarSign className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[9px] uppercase font-bold text-slate-400">Total Pendapatan</p>
                  <p className="text-sm font-extrabold text-slate-800 dark:text-white">Rp {earnings.toLocaleString('id-ID')}</p>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl flex items-center gap-4">
                <div className="h-10 w-10 rounded-full bg-blue-100 dark:bg-blue-950/30 text-blue-600 flex items-center justify-center shrink-0">
                  <Package className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[9px] uppercase font-bold text-slate-400">Total Produk</p>
                  <p className="text-sm font-extrabold text-slate-800 dark:text-white">{products.length}</p>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl flex items-center gap-4">
                <div className="h-10 w-10 rounded-full bg-indigo-100 dark:bg-indigo-950/30 text-indigo-600 flex items-center justify-center shrink-0">
                  <ShoppingBag className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[9px] uppercase font-bold text-slate-400">Pesanan Masuk</p>
                  <p className="text-sm font-extrabold text-slate-800 dark:text-white">{transactions.length}</p>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl flex items-center gap-4">
                <div className="h-10 w-10 rounded-full bg-rose-100 dark:bg-rose-950/30 text-rose-600 flex items-center justify-center shrink-0">
                  <Package className="h-5 w-5 animate-pulse" />
                </div>
                <div>
                  <p className="text-[9px] uppercase font-bold text-slate-400">Stok Menipis</p>
                  <p className="text-sm font-extrabold text-slate-800 dark:text-white">{lowStockList.length}</p>
                </div>
              </div>
            </div>

            {/* Low stock alerts */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-850 pb-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Pemberitahuan Stok Menipis (Kurang dari 3)</h3>
                <button onClick={() => setActiveTab('stok')} className="text-[10px] font-bold text-emerald-600 hover:text-emerald-500">Update Stok</button>
              </div>

              {lowStockList.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">Semua produk Anda memiliki stok yang aman.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {lowStockList.map(prod => (
                    <div key={prod.id} className="border border-rose-200 dark:border-rose-950/50 bg-rose-50/20 dark:bg-rose-950/10 p-3 rounded-xl flex items-center gap-3">
                      <img
                        src={prod.images?.[0]?.url || '/image/product_placeholder.jpg'}
                        alt={prod.name}
                        className="h-10 w-10 rounded object-cover bg-slate-100 shrink-0"
                      />
                      <div className="flex-1 overflow-hidden">
                        <h4 className="text-xs font-bold text-slate-850 dark:text-slate-200 truncate">{prod.name}</h4>
                        <p className="text-[10px] text-rose-500 font-semibold">Tersisa {prod.stock} item lagi!</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: PRODUK (Katalog CRUD) */}
        {activeTab === 'produk' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm space-y-6">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-850 pb-3">
              <h3 className="text-sm font-bold text-slate-800 dark:text-white">
                {editingProduct ? 'Edit Produk' : isAddOpen ? 'Tambah Produk Baru' : 'Katalog Produk Anda'}
              </h3>
              {(isAddOpen || editingProduct) && (
                <button
                  onClick={() => {
                    setIsAddOpen(false);
                    setEditingProduct(null);
                  }}
                  className="text-xs text-slate-500 hover:text-slate-700"
                >
                  Batal
                </button>
              )}
            </div>

            {isAddOpen || editingProduct ? (
              /* Add/Edit Form Layout */
              <form onSubmit={editingProduct ? handleUpdateProductSubmit : handleAddProductSubmit} className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Name */}
                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="text-xs font-bold text-slate-500">Nama Produk</label>
                    <input
                      type="text"
                      name="name"
                      required
                      value={productForm.name}
                      onChange={handleProductInputChange}
                      placeholder="Contoh: Tas Anyaman Pandan Premium"
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-4 text-xs focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  {/* Price */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-500">Harga (Rupiah)</label>
                    <input
                      type="number"
                      name="price"
                      required
                      min="1000"
                      value={productForm.price}
                      onChange={handleProductInputChange}
                      placeholder="125000"
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-4 text-xs focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  {/* Stock */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-500">Jumlah Stok</label>
                    <input
                      type="number"
                      name="stock"
                      required
                      min="0"
                      value={productForm.stock}
                      onChange={handleProductInputChange}
                      placeholder="10"
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-4 text-xs focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  {/* Category select */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-500">Kategori</label>
                    <select
                      name="categoryId"
                      value={productForm.categoryId}
                      onChange={handleProductInputChange}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-4 text-xs focus:outline-none focus:border-emerald-500"
                    >
                      {categories.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Product Image upload */}
                  <div className="space-y-1.5 flex flex-col">
                    <label className="text-xs font-bold text-slate-500">Gambar Produk</label>
                    <div className="flex gap-4 items-center">
                      <div className="h-12 w-12 rounded-lg border border-slate-350 dark:border-slate-700 overflow-hidden bg-slate-100 flex items-center justify-center shrink-0 select-none">
                        {productForm.imageUrl ? (
                          <img src={productForm.imageUrl} alt="Preview" className="h-full w-full object-cover" />
                        ) : (
                          <Upload className="h-5 w-5 text-slate-400" />
                        )}
                      </div>
                      <div className="space-y-1.5 flex-1">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 hover:bg-slate-200 text-[10px] font-semibold py-1.5 px-3 rounded-lg cursor-pointer text-slate-700 dark:text-slate-350"
                        >
                          Pilih File Struk/Foto
                        </button>
                        <input
                          type="file"
                          ref={fileInputRef}
                          onChange={handleProductFileChange}
                          accept="image/*"
                          className="hidden"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Description */}
                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="text-xs font-bold text-slate-500">Deskripsi Produk</label>
                    <textarea
                      name="description"
                      value={productForm.description}
                      onChange={handleProductInputChange}
                      rows={4}
                      placeholder="Tulis deskripsi detail mengenai produk..."
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-4 text-xs focus:outline-none focus:border-emerald-500 resize-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex justify-center items-center py-3 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-450 text-white font-bold text-xs rounded-2xl transition cursor-pointer"
                >
                  {loading ? 'Menyimpan...' : editingProduct ? 'Simpan Perubahan' : 'Tambahkan ke Katalog'}
                </button>
              </form>
            ) : (
              /* Products List Table */
              <div className="overflow-x-auto">
                {products.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">Katalog produk kosong. Klik &quot;Tambah Produk&quot; di atas.</p>
                ) : (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-slate-850 text-[10px] text-slate-450 uppercase font-bold">
                        <th className="py-2.5">Produk</th>
                        <th className="py-2.5">Kategori</th>
                        <th className="py-2.5">Harga</th>
                        <th className="py-2.5 text-center">Stok</th>
                        <th className="py-2.5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-850 text-xs">
                      {products.map(prod => (
                        <tr key={prod.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/10">
                          <td className="py-3 flex items-center gap-3">
                            <img
                              src={prod.images?.[0]?.url || '/image/product_placeholder.jpg'}
                              alt={prod.name}
                              className="h-10 w-10 rounded object-cover bg-slate-100 shrink-0"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = '/image/product_placeholder.jpg';
                              }}
                            />
                            <div className="overflow-hidden">
                              <p className="font-bold text-slate-800 dark:text-slate-200 truncate max-w-xs">{prod.name}</p>
                              <p className="text-[10px] text-slate-400 font-medium">Rating: {prod.rating.toFixed(1)} ⭐</p>
                            </div>
                          </td>
                          <td className="py-3 text-slate-500">{prod.category?.name}</td>
                          <td className="py-3 font-semibold">Rp {prod.price.toLocaleString('id-ID')}</td>
                          <td className="py-3 text-center">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              prod.stock <= 3 ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-650'
                            }`}>
                              {prod.stock}
                            </span>
                          </td>
                          <td className="py-3 text-right space-x-1 whitespace-nowrap">
                            <button
                              onClick={() => handleEditProductClick(prod)}
                              className="p-1.5 rounded hover:bg-slate-100 text-slate-500 hover:text-slate-700 cursor-pointer"
                              title="Edit"
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteProduct(prod.id)}
                              className="p-1.5 rounded hover:bg-rose-50 dark:hover:bg-rose-950/20 text-slate-400 hover:text-rose-600 cursor-pointer"
                              title="Hapus"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: STOK (Quick Stock Adjuster) */}
        {activeTab === 'stok' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm space-y-6">
            <h3 className="text-sm font-bold text-slate-800 dark:text-white border-b border-slate-100 dark:border-slate-850 pb-3">Kelola Stok Produk Cepat</h3>
            
            <div className="overflow-x-auto">
              {products.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">Katalog produk kosong.</p>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-850 text-[10px] text-slate-450 uppercase font-bold">
                      <th className="py-2.5">Nama Produk</th>
                      <th className="py-2.5">Stok Saat Ini</th>
                      <th className="py-2.5">Stok Baru</th>
                      <th className="py-2.5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-850 text-xs">
                    {products.map(prod => {
                      const isChanging = stockChanges[prod.id] !== undefined;
                      const newStockVal = stockChanges[prod.id] !== undefined ? stockChanges[prod.id] : prod.stock;

                      return (
                        <tr key={prod.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/10">
                          <td className="py-3 flex items-center gap-3">
                            <img
                              src={prod.images?.[0]?.url || '/image/product_placeholder.jpg'}
                              alt={prod.name}
                              className="h-8 w-8 rounded object-cover shrink-0"
                            />
                            <span className="font-bold text-slate-800 dark:text-slate-200 truncate max-w-xs">{prod.name}</span>
                          </td>
                          <td className="py-3 text-slate-500 font-semibold">{prod.stock}</td>
                          <td className="py-3">
                            <input
                              type="number"
                              min="0"
                              value={newStockVal}
                              onChange={e => {
                                const val = parseInt(e.target.value);
                                if (val >= 0) {
                                  setStockChanges(prev => ({ ...prev, [prod.id]: val }));
                                }
                              }}
                              className="w-16 bg-slate-50 dark:bg-slate-950 border border-slate-250 dark:border-slate-800 rounded px-2 py-1 focus:outline-none text-center font-bold"
                            />
                          </td>
                          <td className="py-3 text-right">
                            <button
                              onClick={() => handleQuickStockSave(prod.id)}
                              disabled={!isChanging || loading}
                              className="text-[10px] font-bold bg-emerald-600 disabled:bg-slate-100 dark:disabled:bg-slate-800/50 hover:bg-emerald-500 text-white disabled:text-slate-400 py-1.5 px-3 rounded-lg shadow-sm transition cursor-pointer"
                            >
                              Simpan
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: PESANAN MASUK */}
        {activeTab === 'pesanan' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm space-y-6">
            <h3 className="text-sm font-bold text-slate-800 dark:text-white border-b border-slate-100 dark:border-slate-850 pb-3">Daftar Pesanan Masuk Toko</h3>
            
            <div className="space-y-4">
              {transactions.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">Belum ada pesanan pembeli masuk untuk toko Anda.</p>
              ) : (
                transactions.map(tx => (
                  <div key={tx.id} className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3.5 shadow-sm text-xs">
                    {/* Header */}
                    <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-850 pb-2 flex-wrap gap-2">
                      <div className="space-y-0.5">
                        <p className="font-bold text-slate-800 dark:text-white">{tx.id}</p>
                        <p className="text-[10px] text-slate-400">Pembeli: @{tx.user.username} | Tanggal: {new Date(tx.date).toLocaleDateString('id-ID')}</p>
                      </div>
                      <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${
                        tx.paymentStatus === 'Pending' ? 'bg-slate-50 text-slate-500 border-slate-200' :
                        tx.paymentStatus === 'Menunggu Verifikasi' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                        tx.paymentStatus === 'Diproses' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                        tx.paymentStatus === 'Dikirim' ? 'bg-violet-50 text-violet-750 border-violet-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}>
                        {tx.paymentStatus}
                      </span>
                    </div>

                    {/* Products details in this order */}
                    <div className="space-y-2">
                      {tx.items.map((item: any) => (
                        <div key={item.id} className="flex justify-between items-center gap-4 text-xs">
                          <p className="font-medium text-slate-700 dark:text-slate-300 truncate max-w-sm">
                            {item.product.name} <span className="text-slate-400 font-normal">x {item.quantity}</span>
                          </p>
                          <span className="font-bold text-slate-800 dark:text-slate-200">
                            Rp {(item.price * item.quantity).toLocaleString('id-ID')}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Shipping info & action button */}
                    <div className="border-t border-slate-100 dark:border-slate-800 pt-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase">Kirim Ke:</p>
                        <p className="text-[11px] text-slate-650 dark:text-slate-350">{tx.shippingAddress}</p>
                      </div>
                      
                      {tx.paymentStatus === 'Diproses' && (
                        <button
                          onClick={() => handleShipOrder(tx.id)}
                          className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] py-1.5 px-3 rounded-lg shadow-sm cursor-pointer"
                        >
                          Kirim Barang <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 5: PROFIL TOKO */}
        {activeTab === 'profil-toko' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm space-y-6">
            <h3 className="text-sm font-bold text-slate-800 dark:text-white border-b border-slate-100 dark:border-slate-850 pb-3">Profil Toko Penjual</h3>
            
            <form onSubmit={handleShopSubmit} className="space-y-6">
              
              {/* Shop Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500">Nama Toko / UMKM</label>
                <input
                  type="text"
                  name="shopName"
                  required
                  value={shopForm.shopName}
                  onChange={handleShopInputChange}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-4 text-xs focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Shop Description */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500">Deskripsi Singkat Toko</label>
                <textarea
                  name="shopDescription"
                  value={shopForm.shopDescription}
                  onChange={handleShopInputChange}
                  rows={3}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-4 text-xs focus:outline-none focus:border-emerald-500 resize-none"
                />
              </div>

              {/* Shop Address */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500">Alamat Toko Fisik</label>
                <textarea
                  name="shopAddress"
                  value={shopForm.shopAddress}
                  onChange={handleShopInputChange}
                  rows={2}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-4 text-xs focus:outline-none focus:border-emerald-500 resize-none"
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center items-center py-3 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-450 text-white font-bold text-xs rounded-2xl transition cursor-pointer"
              >
                {loading ? 'Menyimpan...' : 'Simpan Profil Toko'}
              </button>

            </form>
          </div>
        )}

      </div>
      {/* Confirm Delete Product Modal */}
      <ConfirmModal
        isOpen={!!productToDelete}
        title="Hapus Produk"
        message="Apakah Anda yakin ingin menghapus produk ini secara permanen? Tindakan ini tidak dapat dibatalkan."
        confirmText="Hapus Produk"
        cancelText="Batal"
        type="danger"
        onConfirm={executeDeleteProduct}
        onCancel={() => setProductToDelete(null)}
      />
    </div>
  );
}
