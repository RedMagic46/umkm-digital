'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import { ShoppingBag, Bell, Award, User, Upload, Key, Package } from 'lucide-react';
import { updateProfileAction } from '@/app/actions/auth';
import { useToast } from '@/components/Toast';
import { useRouter } from 'next/navigation';

interface CustomerDashboardClientProps {
  initialProfile: any;
  transactions: any[];
  activeOrders: any[];
  notifications: any[];
  recommendations: any[];
}

export default function CustomerDashboardClient({
  initialProfile,
  transactions,
  activeOrders,
  recommendations
}: CustomerDashboardClientProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<'overview' | 'profile'>('overview');
  const [profileLoading, setProfileLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Profile Form States
  const customerProfile = initialProfile?.customerProfile || {};
  const [formData, setFormData] = useState({
    fullName: customerProfile.fullName || '',
    phone: customerProfile.phone || '',
    birthdate: customerProfile.birthdate ? new Date(customerProfile.birthdate).toISOString().split('T')[0] : '',
    address: customerProfile.address || '',
    postalCode: customerProfile.postalCode || '',
    receiverPhone: customerProfile.receiverPhone || '',
    avatar: customerProfile.avatar || '',
    password: '',
    confirmPassword: ''
  });

  const [showPasswordChange, setShowPasswordChange] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      toast('File gambar maksimal 2MB.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setFormData(prev => ({ ...prev, avatar: reader.result as string }));
    };
    reader.readAsDataURL(file);
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (showPasswordChange && formData.password !== formData.confirmPassword) {
      toast('Konfirmasi sandi baru tidak cocok.', 'error');
      return;
    }

    setProfileLoading(true);
    const data = new FormData();
    data.append('fullName', formData.fullName);
    data.append('phone', formData.phone);
    data.append('birthdate', formData.birthdate);
    data.append('address', formData.address);
    data.append('postalCode', formData.postalCode);
    data.append('receiverPhone', formData.receiverPhone);
    data.append('avatar', formData.avatar);
    
    if (showPasswordChange && formData.password) {
      data.append('password', formData.password);
    }

    try {
      const res = await updateProfileAction(data);
      if (res.success) {
        toast('Profil Anda berhasil diperbarui!', 'success');
        setFormData(prev => ({ ...prev, password: '', confirmPassword: '' }));
        setShowPasswordChange(false);
        router.refresh();
      } else {
        toast(res.message || 'Gagal memperbarui profil.', 'error');
      }
    } catch {
      toast('Terjadi kesalahan jaringan.', 'error');
    } finally {
      setProfileLoading(false);
    }
  };

  // Calculate expenditure
  const totalExpenditure = transactions
    .filter(tx => ['Diproses', 'Dikirim', 'Selesai'].includes(tx.paymentStatus))
    .reduce((acc, curr) => acc + curr.total, 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
      
      {/* Sidebar Navigation Tabs */}
      <div className="lg:col-span-1 flex flex-col gap-2">
        <button
          onClick={() => setActiveTab('overview')}
          className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl text-xs font-bold transition cursor-pointer text-left ${
            activeTab === 'overview'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-350 hover:bg-slate-50 dark:hover:bg-slate-800/50'
          }`}
        >
          <ShoppingBag className="h-4.5 w-4.5" />
          Ringkasan Akun
        </button>
        <button
          onClick={() => setActiveTab('profile')}
          className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl text-xs font-bold transition cursor-pointer text-left ${
            activeTab === 'profile'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-350 hover:bg-slate-50 dark:hover:bg-slate-800/50'
          }`}
        >
          <User className="h-4.5 w-4.5" />
          Edit Profil Pengguna
        </button>
      </div>

      {/* Main Tab Content Display */}
      <div className="lg:col-span-3">
        {activeTab === 'overview' ? (
          <div className="space-y-6">
            
            {/* Overview Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl flex items-center gap-4">
                <div className="h-10 w-10 rounded-full bg-blue-100 dark:bg-blue-950/30 text-blue-600 flex items-center justify-center shrink-0">
                  <Package className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Total Pesanan</p>
                  <p className="text-lg font-extrabold text-slate-800 dark:text-white">{transactions.length}</p>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl flex items-center gap-4">
                <div className="h-10 w-10 rounded-full bg-amber-100 dark:bg-amber-950/30 text-amber-600 flex items-center justify-center shrink-0">
                  <Bell className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Pesanan Aktif</p>
                  <p className="text-lg font-extrabold text-slate-800 dark:text-white">{activeOrders.length}</p>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl flex items-center gap-4">
                <div className="h-10 w-10 rounded-full bg-emerald-100 dark:bg-emerald-950/30 text-emerald-600 flex items-center justify-center shrink-0">
                  <Award className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Total Belanja</p>
                  <p className="text-sm font-extrabold text-slate-800 dark:text-white">Rp {totalExpenditure.toLocaleString('id-ID')}</p>
                </div>
              </div>
            </div>

            {/* Active Orders List */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-bold text-slate-800 dark:text-white">Daftar Pesanan Aktif</h3>
                <Link href="/riwayat-transaksi" className="text-[10px] font-bold text-emerald-600 hover:text-emerald-500">Lihat Semua</Link>
              </div>

              {activeOrders.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">Tidak ada pesanan aktif saat ini.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-850">
                  {activeOrders.map(tx => (
                    <div key={tx.id} className="py-3 flex justify-between items-center gap-4">
                      <div>
                        <p className="text-xs font-bold text-slate-800 dark:text-white">{tx.id}</p>
                        <p className="text-[10px] text-slate-400">Total: Rp {tx.total.toLocaleString('id-ID')}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          tx.paymentStatus === 'Pending' ? 'bg-slate-100 text-slate-600' :
                          tx.paymentStatus === 'Menunggu Verifikasi' ? 'bg-amber-100 text-amber-700' :
                          tx.paymentStatus === 'Diproses' ? 'bg-blue-100 text-blue-700' :
                          tx.paymentStatus === 'Dikirim' ? 'bg-violet-100 text-violet-750' : 'bg-emerald-100 text-emerald-700'
                        }`}>
                          {tx.paymentStatus}
                        </span>
                        <Link
                          href={tx.paymentStatus === 'Pending' ? `/pembayaran-qris/${tx.id}` : `/riwayat-transaksi`}
                          className="text-[10px] font-bold text-emerald-600 hover:text-emerald-500 border border-emerald-600 rounded px-2.5 py-1"
                        >
                          {tx.paymentStatus === 'Pending' ? 'Bayar' : 'Detail'}
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recommended Products */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-800 dark:text-white">Rekomendasi Produk Lokal</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {recommendations.map(product => (
                  <div key={product.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 rounded-2xl flex items-center gap-3 shadow-sm hover:border-emerald-500 transition">
                    <img
                      src={product.images?.[0]?.url || '/image/product_placeholder.jpg'}
                      alt={product.name}
                      className="h-14 w-14 rounded-lg object-cover bg-slate-100 shrink-0"
                    />
                    <div className="flex-1 overflow-hidden space-y-0.5">
                      <h4 className="text-xs font-bold text-slate-800 dark:text-white truncate">{product.name}</h4>
                      <p className="text-xs font-extrabold text-slate-900 dark:text-emerald-400">Rp {product.price.toLocaleString('id-ID')}</p>
                      <Link href={`/detail-produk/${product.id}`} className="inline-block text-[9px] font-bold text-emerald-600 hover:text-emerald-500">Lihat Detail &rarr;</Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        ) : (
          /* Profile Settings Form */
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm space-y-6">
            <h3 className="text-sm font-bold text-slate-800 dark:text-white border-b border-slate-100 dark:border-slate-850 pb-3">Edit Profil Anda</h3>
            
            <form onSubmit={handleProfileSubmit} className="space-y-6">
              
              {/* Avatar upload */}
              <div className="flex items-center gap-4 bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
                <div className="relative h-16 w-16 rounded-full overflow-hidden border border-slate-300 dark:border-slate-700 bg-slate-200 dark:bg-slate-800 shrink-0">
                  {formData.avatar ? (
                    <img src={formData.avatar} alt="User Avatar" className="h-full w-full object-cover" />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-slate-400 font-bold uppercase">{initialProfile?.username?.substring(0,2)}</div>
                  )}
                </div>
                <div className="space-y-1.5">
                  <span className="text-xs text-slate-500 font-bold">Foto Profil</span>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 text-slate-600 dark:text-slate-350 text-[10px] font-semibold py-1.5 px-3 rounded-lg cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5" /> Pilih Foto
                  </button>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="image/*"
                    className="hidden"
                  />
                  <p className="text-[9px] text-slate-400">File PNG, JPG atau WEBP. Maksimal 2MB.</p>
                </div>
              </div>

              {/* Form Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Full Name */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500">Nama Lengkap Penerima</label>
                  <input
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleInputChange}
                    required
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-4 text-xs text-slate-800 dark:text-slate-250 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* Phone */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500">Nomor Telepon Pembeli</label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-4 text-xs text-slate-800 dark:text-slate-250 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* Birthdate */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500">Tanggal Lahir</label>
                  <input
                    type="date"
                    name="birthdate"
                    value={formData.birthdate}
                    onChange={handleInputChange}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-4 text-xs text-slate-800 dark:text-slate-250 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* Receiver Phone */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500">Nomor HP Penerima Paket</label>
                  <input
                    type="tel"
                    name="receiverPhone"
                    value={formData.receiverPhone}
                    onChange={handleInputChange}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-4 text-xs text-slate-800 dark:text-slate-250 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* Shipping Address (Span 2) */}
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-bold text-slate-500">Alamat Lengkap Pengiriman</label>
                  <textarea
                    name="address"
                    value={formData.address}
                    onChange={handleInputChange}
                    rows={3}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-4 text-xs text-slate-800 dark:text-slate-250 focus:outline-none focus:border-emerald-500 resize-none"
                  />
                </div>

                {/* Postal Code */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500">Kode Pos</label>
                  <input
                    type="text"
                    name="postalCode"
                    value={formData.postalCode}
                    onChange={handleInputChange}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-4 text-xs text-slate-800 dark:text-slate-250 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Password change option */}
              <div className="border-t border-slate-100 dark:border-slate-850 pt-4 space-y-4">
                <button
                  type="button"
                  onClick={() => setShowPasswordChange(!showPasswordChange)}
                  className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-700 dark:text-slate-450 cursor-pointer"
                >
                  <Key className="h-4 w-4" /> Ubah Kata Sandi Akun
                </button>

                {showPasswordChange && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-slide-up">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-500">Sandi Baru</label>
                      <input
                        type="password"
                        name="password"
                        value={formData.password}
                        onChange={handleInputChange}
                        placeholder="Minimal 6 karakter"
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-4 text-xs focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-500">Ulangi Sandi Baru</label>
                      <input
                        type="password"
                        name="confirmPassword"
                        value={formData.confirmPassword}
                        onChange={handleInputChange}
                        placeholder="Konfirmasi kata sandi"
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-4 text-xs focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Submit Profile */}
              <button
                type="submit"
                disabled={profileLoading}
                className="w-full flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-450 text-white font-bold text-xs py-3 rounded-2xl transition cursor-pointer"
              >
                {profileLoading ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>

            </form>
          </div>
        )}
      </div>

    </div>
  );
}
