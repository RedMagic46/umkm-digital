'use client';

import React, { useState, useEffect } from 'react';
import { 
  Shield, Sparkles, User, List, Database, Check, X, ShieldAlert, 
  Award, FileText, ArrowDown, Activity, Trash2, Plus, Edit, 
  ShoppingBag, TrendingUp, DollarSign, AlertTriangle
} from 'lucide-react';
import { verifyPaymentAction } from '@/app/actions/payment';
import { 
  updateUserStatusAction, 
  createCategoryAction, 
  deleteCategoryAction, 
  triggerBackupAction, 
  getSystemMonitorStats,
  createUserAction,
  editUserAction,
  deleteUserAction,
  adminUpdateProductAction,
  adminDeleteProductAction,
  adminUpdateStockAction
} from '@/app/actions/admin';
import { updateTransactionStatusAction } from '@/app/actions/transaction';
import { useToast } from '@/components/Toast';
import { useRouter } from 'next/navigation';
import { Role } from '@prisma/client';
import ConfirmModal from '@/components/ConfirmModal';

interface AdminDashboardClientProps {
  stats: any;
  users: any[];
  categories: any[];
  pendingPayments: any[];
  products: any[];
  transactions: any[];
  currentUser: {
    id: string;
    username: string;
    email: string;
    role: string;
  } | null;
}

export default function AdminDashboardClient({
  stats,
  users,
  categories,
  pendingPayments,
  products,
  transactions,
  currentUser
}: AdminDashboardClientProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<
    'ringkasan' | 'verifikasi' | 'pengguna' | 'kategori' | 'produk' | 'stok' | 'transaksi' | 'laporan' | 'backup-monitor'
  >('ringkasan');
  const [loading, setLoading] = useState(false);

  // Verification Proof Preview modal
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // Category State
  const [newCategoryName, setNewCategoryName] = useState('');

  // Backup State
  const [backupInfo, setBackupInfo] = useState<{ filename: string; url: string } | null>(null);

  // User CRUD states
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newUserData, setNewUserData] = useState({
    username: '',
    email: '',
    password: '',
    role: 'CUSTOMER' as Role,
    status: 'aktif'
  });

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editUserData, setEditUserData] = useState({
    username: '',
    email: '',
    password: '',
    role: 'CUSTOMER' as Role,
    status: 'aktif'
  });

  // Product Edit State
  const [editingProduct, setEditingProduct] = useState<any | null>(null);
  const [productForm, setProductForm] = useState({
    name: '',
    price: 0,
    stock: 0,
    categoryId: '',
    description: ''
  });

  // Stock Quick Edit State
  const [editingStockId, setEditingStockId] = useState<string | null>(null);
  const [quickStockVal, setQuickStockVal] = useState<number>(0);

  // Transaction filter state
  const [txFilter, setTxFilter] = useState<string>('Semua');

  // Transaction details preview modal
  const [previewTx, setPreviewTx] = useState<any | null>(null);

  // Custom Confirm Modal State
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    type?: 'danger' | 'warning' | 'info';
    action: () => void | Promise<void>;
  }>({
    isOpen: false,
    title: '',
    message: '',
    action: () => {}
  });

  // System monitor state
  const [sysStats, setSysStats] = useState<any>({
    cpu: 12,
    memory: { used: '45.2', total: '1024' },
    disk: 44,
    uptime: '1204',
    activeSockets: 5
  });

  // Query performance stats periodically when on backup-monitor tab
  useEffect(() => {
    if (activeTab !== 'backup-monitor') return;

    const fetchSysStats = async () => {
      const res = await getSystemMonitorStats();
      if (res?.success) {
        setSysStats(res.stats);
      }
    };

    fetchSysStats();
    const interval = setInterval(fetchSysStats, 4000);
    return () => clearInterval(interval);
  }, [activeTab]);

  const handleVerify = async (txId: string, isApproved: boolean) => {
    setConfirmModal({
      isOpen: true,
      title: isApproved ? 'Setujui Pembayaran' : 'Tolak Pembayaran',
      message: `Apakah Anda yakin ingin ${isApproved ? 'menerima' : 'menolak'} pembayaran ini?`,
      confirmText: isApproved ? 'Setujui' : 'Tolak',
      type: isApproved ? 'info' : 'danger',
      action: async () => {
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
        setLoading(true);
        try {
          const res = await verifyPaymentAction(txId, isApproved);
          if (res.success) {
            toast(res.message || 'Pembayaran diperbarui.', 'success');
            router.refresh();
          } else {
            toast(res.message || 'Gagal memproses pembayaran.', 'error');
          }
        } catch {
          toast('Terjadi kesalahan.', 'error');
        } finally {
          setLoading(false);
        }
      }
    });
  };

  const handleToggleUserStatus = async (userId: string, currentStatus: string) => {
    if (currentUser && userId === currentUser.id) {
      toast('Anda tidak dapat menonaktifkan akun Anda sendiri.', 'error');
      return;
    }
    const nextStatus = currentStatus === 'aktif' ? 'nonaktif' : 'aktif';
    setConfirmModal({
      isOpen: true,
      title: nextStatus === 'aktif' ? 'Aktifkan Pengguna' : 'Nonaktifkan Pengguna',
      message: `Ubah status pengguna ini menjadi "${nextStatus}"?`,
      confirmText: nextStatus === 'aktif' ? 'Aktifkan' : 'Nonaktifkan',
      type: nextStatus === 'aktif' ? 'info' : 'danger',
      action: async () => {
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
        setLoading(true);
        try {
          const res = await updateUserStatusAction(userId, nextStatus);
          if (res.success) {
            toast('Status pengguna berhasil diubah.', 'success');
            router.refresh();
          } else {
            toast(res.message || 'Gagal mengubah status.', 'error');
          }
        } catch {
          toast('Terjadi kesalahan.', 'error');
        } finally {
          setLoading(false);
        }
      }
    });
  };

  const handleChangeUserRole = async (userId: string, newRole: Role) => {
    if (currentUser && userId === currentUser.id) {
      toast('Anda tidak dapat mengubah role Anda sendiri.', 'error');
      return;
    }
    setConfirmModal({
      isOpen: true,
      title: 'Ubah Role Pengguna',
      message: `Ubah role pengguna ini menjadi "${newRole}"?`,
      confirmText: 'Ubah Role',
      type: 'warning',
      action: async () => {
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
        setLoading(true);
        try {
          const res = await updateUserStatusAction(userId, undefined, newRole);
          if (res.success) {
            toast('Role pengguna berhasil diubah.', 'success');
            router.refresh();
          } else {
            toast(res.message || 'Gagal mengubah role.', 'error');
          }
        } catch {
          toast('Terjadi kesalahan.', 'error');
        } finally {
          setLoading(false);
        }
      }
    });
  };

  const handleEditProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    setLoading(true);
    try {
      const res = await adminUpdateProductAction(editingProduct.id, productForm);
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

  const handleDeleteProduct = async (id: string, name: string) => {
    setConfirmModal({
      isOpen: true,
      title: 'Hapus Produk',
      message: `Apakah Anda yakin ingin menghapus produk "${name}"?`,
      confirmText: 'Hapus',
      type: 'danger',
      action: async () => {
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
        setLoading(true);
        try {
          const res = await adminDeleteProductAction(id);
          if (res.success) {
            toast(res.message || 'Produk berhasil dihapus.', 'success');
            router.refresh();
          } else {
            toast(res.message || 'Gagal menghapus produk.', 'error');
          }
        } catch {
          toast('Terjadi kesalahan.', 'error');
        } finally {
          setLoading(false);
        }
      }
    });
  };

  const handleQuickStockSave = async (productId: string) => {
    if (quickStockVal < 0) {
      toast('Stok tidak boleh negatif.', 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await adminUpdateStockAction(productId, quickStockVal);
      if (res.success) {
        toast('Stok berhasil diperbarui!', 'success');
        setEditingStockId(null);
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

  const handleUpdateTxStatus = async (txId: string, status: string) => {
    setConfirmModal({
      isOpen: true,
      title: 'Perbarui Status Transaksi',
      message: `Apakah Anda yakin ingin mengubah status transaksi ini menjadi "${status}"?`,
      confirmText: 'Ubah Status',
      type: 'warning',
      action: async () => {
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
        setLoading(true);
        try {
          const res = await updateTransactionStatusAction(txId, status);
          if (res.success) {
            toast('Status transaksi berhasil diperbarui.', 'success');
            router.refresh();
          } else {
            toast(res.message || 'Gagal memperbarui status transaksi.', 'error');
          }
        } catch {
          toast('Terjadi kesalahan.', 'error');
        } finally {
          setLoading(false);
        }
      }
    });
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserData.username.trim() || !newUserData.email.trim() || !newUserData.password) {
      toast('Username, email, dan password wajib diisi.', 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await createUserAction(newUserData);
      if (res.success) {
        toast('Pengguna berhasil ditambahkan!', 'success');
        setIsCreateModalOpen(false);
        setNewUserData({
          username: '',
          email: '',
          password: '',
          role: 'CUSTOMER',
          status: 'aktif'
        });
        router.refresh();
      } else {
        toast(res.message || 'Gagal menambahkan pengguna.', 'error');
      }
    } catch {
      toast('Terjadi kesalahan.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUserId) return;
    if (!editUserData.username.trim() || !editUserData.email.trim()) {
      toast('Username dan email wajib diisi.', 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await editUserAction(editingUserId, editUserData);
      if (res.success) {
        toast('Informasi pengguna berhasil diperbarui!', 'success');
        setIsEditModalOpen(false);
        setEditingUserId(null);
        setEditUserData({
          username: '',
          email: '',
          password: '',
          role: 'CUSTOMER',
          status: 'aktif'
        });
        router.refresh();
      } else {
        toast(res.message || 'Gagal memperbarui pengguna.', 'error');
      }
    } catch {
      toast('Terjadi kesalahan.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId: string, username: string) => {
    if (currentUser && userId === currentUser.id) {
      toast('Anda tidak dapat menghapus akun Anda sendiri.', 'error');
      return;
    }

    setConfirmModal({
      isOpen: true,
      title: 'Hapus Pengguna',
      message: `Apakah Anda yakin ingin menghapus pengguna @${username}? Tindakan ini permanen dan tidak dapat dibatalkan.`,
      confirmText: 'Hapus',
      type: 'danger',
      action: async () => {
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
        setLoading(true);
        try {
          const res = await deleteUserAction(userId);
          if (res.success) {
            toast('Pengguna berhasil dihapus.', 'success');
            router.refresh();
          } else {
            toast(res.message || 'Gagal menghapus pengguna.', 'error');
          }
        } catch {
          toast('Terjadi kesalahan.', 'error');
        } finally {
          setLoading(false);
        }
      }
    });
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;

    setLoading(true);
    try {
      const res = await createCategoryAction(newCategoryName.trim());
      if (res.success) {
        toast('Kategori berhasil ditambahkan!', 'success');
        setNewCategoryName('');
        router.refresh();
      } else {
        toast(res.message || 'Gagal menambahkan kategori.', 'error');
      }
    } catch {
      toast('Terjadi kesalahan.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    setConfirmModal({
      isOpen: true,
      title: 'Hapus Kategori',
      message: 'Apakah Anda yakin ingin menghapus kategori ini? Tindakan ini tidak dapat dibatalkan.',
      confirmText: 'Hapus',
      type: 'danger',
      action: async () => {
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
        setLoading(true);
        try {
          const res = await deleteCategoryAction(id);
          if (res.success) {
            toast('Kategori berhasil dihapus.', 'success');
            router.refresh();
          } else {
            toast(res.message || 'Gagal menghapus kategori.', 'error');
          }
        } catch {
          toast('Terjadi kesalahan.', 'error');
        } finally {
          setLoading(false);
        }
      }
    });
  };

  const handleTriggerBackup = async () => {
    setLoading(true);
    try {
      const res = await triggerBackupAction();
      if (res.success) {
        toast('Backup database berhasil dibuat!', 'success');
        setBackupInfo({
          filename: res.filename!,
          url: res.downloadUrl!
        });
      } else {
        toast(res.message || 'Gagal membuat backup database.', 'error');
      }
    } catch {
      toast('Terjadi kesalahan.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 animate-fade-in pb-12">
      
      {/* Header (Full width) */}
      <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Dashboard Admin</span>
          <h1 className="text-xl font-bold text-slate-800 dark:text-white">Admin Control Center</h1>
          <p className="text-xs text-slate-400">Verifikasi bukti transfer QRIS, atur kategori, kelola data pengguna, dan backup database.</p>
        </div>
      </div>

      {/* Tabs Menu Column */}
      <div className="lg:col-span-1 flex flex-col gap-2 shrink-0">
        <button
          onClick={() => setActiveTab('ringkasan')}
          className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl text-xs font-bold text-left cursor-pointer transition ${
            activeTab === 'ringkasan' ? 'bg-emerald-600 text-white shadow-md' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-650 dark:text-slate-350 hover:bg-slate-50'
          }`}
        >
          <Sparkles className="h-4.5 w-4.5" /> Ringkasan Sistem
        </button>
        <button
          onClick={() => setActiveTab('laporan')}
          className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl text-xs font-bold text-left cursor-pointer transition ${
            activeTab === 'laporan' ? 'bg-emerald-600 text-white shadow-md' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-650 dark:text-slate-350 hover:bg-slate-50'
          }`}
        >
          <TrendingUp className="h-4.5 w-4.5" /> Laporan Penjualan
        </button>
        <button
          onClick={() => setActiveTab('verifikasi')}
          className={`flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold cursor-pointer transition ${
            activeTab === 'verifikasi' ? 'bg-emerald-600 text-white shadow-md' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-650 dark:text-slate-350 hover:bg-slate-50'
          }`}
        >
          <span className="flex items-center gap-2.5">
            <Shield className="h-4.5 w-4.5" /> Verifikasi Bayar
          </span>
          {pendingPayments.length > 0 && (
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
              activeTab === 'verifikasi' ? 'bg-white text-emerald-700' : 'bg-amber-100 text-amber-700'
            }`}>
              {pendingPayments.length}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('transaksi')}
          className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl text-xs font-bold text-left cursor-pointer transition ${
            activeTab === 'transaksi' ? 'bg-emerald-600 text-white shadow-md' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-650 dark:text-slate-350 hover:bg-slate-50'
          }`}
        >
          <FileText className="h-4.5 w-4.5" /> Kelola Transaksi
        </button>
        <button
          onClick={() => setActiveTab('pengguna')}
          className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl text-xs font-bold text-left cursor-pointer transition ${
            activeTab === 'pengguna' ? 'bg-emerald-600 text-white shadow-md' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-650 dark:text-slate-350 hover:bg-slate-50'
          }`}
        >
          <User className="h-4.5 w-4.5" /> Kelola Pengguna
        </button>
        <button
          onClick={() => setActiveTab('produk')}
          className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl text-xs font-bold text-left cursor-pointer transition ${
            activeTab === 'produk' ? 'bg-emerald-600 text-white shadow-md' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-650 dark:text-slate-350 hover:bg-slate-50'
          }`}
        >
          <ShoppingBag className="h-4.5 w-4.5" /> Kelola Produk
        </button>
        <button
          onClick={() => setActiveTab('stok')}
          className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl text-xs font-bold text-left cursor-pointer transition ${
            activeTab === 'stok' ? 'bg-emerald-600 text-white shadow-md' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-650 dark:text-slate-350 hover:bg-slate-50'
          }`}
        >
          <Activity className="h-4.5 w-4.5" /> Kelola Stok
        </button>
        <button
          onClick={() => setActiveTab('kategori')}
          className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl text-xs font-bold text-left cursor-pointer transition ${
            activeTab === 'kategori' ? 'bg-emerald-600 text-white shadow-md' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-650 dark:text-slate-350 hover:bg-slate-50'
          }`}
        >
          <List className="h-4.5 w-4.5" /> Kelola Kategori
        </button>
        <button
          onClick={() => setActiveTab('backup-monitor')}
          className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl text-xs font-bold text-left cursor-pointer transition ${
            activeTab === 'backup-monitor' ? 'bg-emerald-600 text-white shadow-md' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-650 dark:text-slate-350 hover:bg-slate-50'
          }`}
        >
          <Database className="h-4.5 w-4.5" /> Backup & Monitor
        </button>
      </div>

      {/* Main Tab Panel Display */}
      <div className="lg:col-span-3 space-y-6">
        
        {/* TAB 1: RINGKASAN */}
        {activeTab === 'ringkasan' && stats && (
          <div className="space-y-6">
            {/* Stats Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl flex items-center gap-4">
                <div className="h-10 w-10 rounded-full bg-emerald-100 dark:bg-emerald-950/30 text-emerald-600 flex items-center justify-center shrink-0">
                  <Award className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[9px] uppercase font-bold text-slate-400">Total Penjualan</p>
                  <p className="text-sm font-extrabold text-slate-800 dark:text-white">Rp {stats.totalSales.toLocaleString('id-ID')}</p>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl flex items-center gap-4">
                <div className="h-10 w-10 rounded-full bg-blue-100 dark:bg-blue-950/30 text-blue-600 flex items-center justify-center shrink-0">
                  <User className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[9px] uppercase font-bold text-slate-400">Total Pengguna</p>
                  <p className="text-sm font-extrabold text-slate-800 dark:text-white">{stats.totalUsers}</p>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl flex items-center gap-4">
                <div className="h-10 w-10 rounded-full bg-purple-100 dark:bg-purple-950/30 text-purple-600 flex items-center justify-center shrink-0">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[9px] uppercase font-bold text-slate-400">Total Transaksi</p>
                  <p className="text-sm font-extrabold text-slate-800 dark:text-white">{stats.totalTransactions}</p>
                </div>
              </div>
            </div>

            {/* Sales Chart Mock (Visual details) */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Grafik Penjualan Bulanan (Rp)</h3>
              <div className="h-48 flex items-end gap-4 pt-4 px-2 border-b border-l border-slate-200 dark:border-slate-800">
                {stats.graphData.map((d: any, idx: number) => {
                  const maxVal = Math.max(...stats.graphData.map((x: any) => x.sales));
                  const percentage = (d.sales / maxVal) * 100;
                  return (
                    <div key={idx} className="flex-1 flex flex-col items-center gap-2 group cursor-default">
                      <div className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400 opacity-0 group-hover:opacity-100 transition">
                        {(d.sales / 1000000).toFixed(1)}M
                      </div>
                      <div
                        className="w-full bg-emerald-600 dark:bg-emerald-700 hover:bg-emerald-500 rounded-t-lg transition-all duration-500"
                        style={{ height: `${percentage * 0.8}%` }}
                      />
                      <span className="text-[10px] text-slate-450 font-bold">{d.month}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Low stock alerts admin view */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <ShieldAlert className="h-4.5 w-4.5 text-rose-500" /> Produk Stok Menipis
                </h3>
                {stats.lowStockProducts.length === 0 ? (
                  <p className="text-xs text-slate-450">Semua produk aman.</p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-850">
                    {stats.lowStockProducts.map((p: any) => (
                      <div key={p.id} className="py-2.5 flex justify-between items-center text-xs">
                        <span className="font-medium text-slate-700 dark:text-slate-300 truncate max-w-[200px]">{p.name}</span>
                        <span className="bg-rose-100 text-rose-700 text-[10px] font-bold px-2 py-0.5 rounded">Stok: {p.stock}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Best selling */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Produk Terlaris (Kuantitas)</h3>
                {stats.topSelling.length === 0 ? (
                  <p className="text-xs text-slate-450">Belum ada transaksi.</p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-850">
                    {stats.topSelling.map((item: any, idx: number) => (
                      <div key={idx} className="py-2.5 flex justify-between items-center text-xs">
                        <span className="font-medium text-slate-700 dark:text-slate-300 truncate max-w-[200px]">{item.product.name}</span>
                        <span className="font-bold text-emerald-600">{item.sales} Terjual</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

          </div>
        )}

        {/* TAB 2: VERIFIKASI PEMBAYARAN */}
        {activeTab === 'verifikasi' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm space-y-6">
            <h3 className="text-sm font-bold text-slate-800 dark:text-white border-b border-slate-100 dark:border-slate-850 pb-3">Antrean Verifikasi Pembayaran QRIS</h3>
            
            {pendingPayments.length === 0 ? (
              <p className="text-xs text-slate-450 text-center py-6">Tidak ada pembayaran menunggu verifikasi saat ini.</p>
            ) : (
              <div className="space-y-4">
                {pendingPayments.map(tx => (
                  <div key={tx.id} className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-4 text-xs">
                    <div className="flex justify-between items-center flex-wrap gap-2">
                      <div>
                        <p className="font-bold text-slate-800 dark:text-white">{tx.id}</p>
                        <p className="text-[10px] text-slate-400">Pembeli: @{tx.user?.username} | Telepon: {tx.phone}</p>
                      </div>
                      <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                        Rp {tx.total.toLocaleString('id-ID')}
                      </span>
                    </div>

                    {/* Receipt Preview Trigger */}
                    {tx.proofImage && (
                      <div className="flex gap-4 items-center">
                        <button
                          type="button"
                          onClick={() => setPreviewImage(tx.proofImage)}
                          className="h-16 w-16 rounded-xl border border-slate-300 dark:border-slate-700 overflow-hidden bg-slate-100 shrink-0 select-none cursor-pointer flex items-center justify-center hover:scale-105 transition"
                        >
                          <img src={tx.proofImage} alt="Struk Preview" className="h-full w-full object-cover" />
                        </button>
                        <div className="space-y-1">
                          <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">Bukti Transfer QRIS</p>
                          <button
                            type="button"
                            onClick={() => setPreviewImage(tx.proofImage)}
                            className="text-[10px] text-emerald-600 font-bold hover:text-emerald-500 cursor-pointer"
                          >
                            Lihat Struk Penuh &rarr;
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="border-t border-slate-100 dark:border-slate-800 pt-3 flex justify-end gap-2">
                      <button
                        onClick={() => handleVerify(tx.id, false)}
                        disabled={loading}
                        className="inline-flex items-center gap-1 text-[11px] font-bold border border-rose-250 hover:bg-rose-50 dark:hover:bg-rose-950/20 text-rose-600 py-1.5 px-3 rounded-lg transition cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" /> Tolak
                      </button>
                      <button
                        onClick={() => handleVerify(tx.id, true)}
                        disabled={loading}
                        className="inline-flex items-center gap-1 text-[11px] font-bold bg-emerald-600 hover:bg-emerald-500 text-white py-1.5 px-4.5 rounded-lg transition shadow-sm cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" /> Setujui
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: KELOLA PENGGUNA */}
        {activeTab === 'pengguna' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm space-y-6 animate-fade-in">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 dark:border-slate-850 pb-3">
              <h3 className="text-sm font-bold text-slate-800 dark:text-white">Kelola Pengguna Sistem</h3>
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2 px-4 rounded-xl transition shadow-sm cursor-pointer"
              >
                <Plus className="h-4 w-4" /> Tambah Pengguna
              </button>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-850 text-[10px] text-slate-450 uppercase font-bold">
                    <th className="py-2.5">Username</th>
                    <th className="py-2.5">Email</th>
                    <th className="py-2.5">Role</th>
                    <th className="py-2.5 text-center">Status</th>
                    <th className="py-2.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                  {users.map(u => {
                    const isSelf = !!(currentUser && u.id === currentUser.id);
                    return (
                      <tr key={u.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/10">
                        <td className="py-3 font-bold text-slate-800 dark:text-slate-250">
                          @{u.username}
                          {isSelf && <span className="ml-1.5 text-[9px] bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-slate-500">Anda</span>}
                        </td>
                        <td className="py-3 text-slate-500">{u.email}</td>
                        <td className="py-3">
                          <select
                            value={u.role}
                            onChange={e => handleChangeUserRole(u.id, e.target.value as Role)}
                            disabled={isSelf}
                            className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded px-2 py-1 text-xs disabled:opacity-60 disabled:cursor-not-allowed text-slate-800 dark:text-slate-200"
                          >
                            <option value="CUSTOMER">CUSTOMER</option>
                            <option value="SELLER">SELLER</option>
                            <option value="ADMIN">ADMIN</option>
                          </select>
                        </td>
                        <td className="py-3 text-center">
                          <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                            u.status === 'aktif' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                          }`}>
                            {u.status}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <div className="flex justify-end items-center gap-1.5">
                            {!isSelf && (
                              <button
                                onClick={() => handleToggleUserStatus(u.id, u.status)}
                                className="text-[10px] font-bold border border-slate-250 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 px-2 py-1.5 rounded-lg text-slate-700 dark:text-slate-300 transition cursor-pointer"
                              >
                                {u.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan'}
                              </button>
                            )}
                            <button
                              onClick={() => {
                                setEditingUserId(u.id);
                                setEditUserData({
                                  username: u.username,
                                  email: u.email,
                                  password: '',
                                  role: u.role,
                                  status: u.status
                                });
                                setIsEditModalOpen(true);
                              }}
                              disabled={isSelf}
                              className="inline-flex items-center gap-1 text-[10px] font-bold border border-slate-250 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 px-2 py-1.5 rounded-lg text-slate-700 dark:text-slate-300 disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
                            >
                              <Edit className="h-3 w-3" /> Edit
                            </button>
                            <button
                              onClick={() => handleDeleteUser(u.id, u.username)}
                              disabled={isSelf}
                              className="inline-flex items-center gap-1 text-[10px] font-bold border border-rose-250 hover:bg-rose-50 dark:hover:bg-rose-950/20 text-rose-600 disabled:opacity-50 disabled:cursor-not-allowed px-2 py-1.5 rounded-lg transition cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" /> Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: LAPORAN PENJUALAN */}
        {activeTab === 'laporan' && stats && (
          <div className="space-y-6 animate-fade-in">
            {/* Cards Overview */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-3xl shadow-sm flex items-center gap-4">
                <div className="h-10 w-10 rounded-full bg-emerald-100 dark:bg-emerald-950/20 text-emerald-600 flex items-center justify-center shrink-0">
                  <DollarSign className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[9px] uppercase font-bold text-slate-400">Total Penjualan Kotor</p>
                  <p className="text-sm font-extrabold text-slate-800 dark:text-white">Rp {stats.totalSales.toLocaleString('id-ID')}</p>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-3xl shadow-sm flex items-center gap-4">
                <div className="h-10 w-10 rounded-full bg-blue-100 dark:bg-blue-950/20 text-blue-600 flex items-center justify-center shrink-0">
                  <ShoppingBag className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[9px] uppercase font-bold text-slate-400">Total Transaksi</p>
                  <p className="text-sm font-extrabold text-slate-800 dark:text-white">{stats.totalTransactions} Transaksi</p>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-3xl shadow-sm flex items-center gap-4">
                <div className="h-10 w-10 rounded-full bg-amber-100 dark:bg-amber-950/20 text-amber-600 flex items-center justify-center shrink-0">
                  <TrendingUp className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[9px] uppercase font-bold text-slate-400">Rata-rata Transaksi</p>
                  <p className="text-sm font-extrabold text-slate-800 dark:text-white">
                    Rp {stats.totalTransactions > 0 ? Math.floor(stats.totalSales / stats.totalTransactions).toLocaleString('id-ID') : 0}
                  </p>
                </div>
              </div>
            </div>

            {/* Sales Chart representation (Elegant CSS Flex columns) */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-sm space-y-4">
              <h3 className="text-xs font-bold text-slate-800 dark:text-white uppercase tracking-wider text-slate-450">Tren Penjualan Bulanan</h3>
              <div className="h-48 flex items-end justify-between gap-2.5 pt-4 border-b border-slate-100 dark:border-slate-850 pb-2 px-2">
                {stats.graphData.map((data: any) => {
                  const maxVal = Math.max(...stats.graphData.map((d: any) => d.sales));
                  const percentage = maxVal > 0 ? (data.sales / maxVal) * 100 : 0;
                  return (
                    <div key={data.month} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                      <div className="relative w-full flex justify-center">
                        {/* Hover Tooltip */}
                        <div className="absolute bottom-full mb-1 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800 text-white text-[9px] px-1.5 py-0.5 rounded shadow whitespace-nowrap z-10">
                          Rp {data.sales.toLocaleString('id-ID')}
                        </div>
                      </div>
                      <div 
                        style={{ height: `${percentage}%` }}
                        className="w-full max-w-[32px] rounded-t-lg bg-gradient-to-t from-emerald-600 to-teal-500 shadow-sm transition-all group-hover:from-emerald-500 group-hover:to-teal-400"
                      />
                      <span className="text-[10px] font-bold text-slate-400">{data.month}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Top Products & Top Sellers Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Column 1: Top Products */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-sm space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-450 border-b border-slate-100 dark:border-slate-855 pb-2">Produk Terlaris</h4>
                <div className="space-y-3">
                  {stats.topSelling.length === 0 ? (
                    <p className="text-xs text-slate-400 py-4 text-center">Belum ada data penjualan.</p>
                  ) : (
                    stats.topSelling.map((item: any) => (
                      <div key={item.product.id} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <div className="h-8 w-8 rounded-lg overflow-hidden shrink-0 border border-slate-100 bg-slate-50 flex items-center justify-center">
                            {item.product.images?.[0] ? (
                              <img src={item.product.images[0].url} alt={item.product.name} className="h-full w-full object-cover" />
                            ) : (
                              <ShoppingBag className="h-4 w-4 text-slate-400" />
                            )}
                          </div>
                          <div>
                            <p className="font-bold text-slate-750 dark:text-slate-250 truncate max-w-[150px]">{item.product.name}</p>
                            <p className="text-[10px] text-slate-400">Rp {item.product.price.toLocaleString('id-ID')}</p>
                          </div>
                        </div>
                        <span className="text-[11px] font-extrabold text-emerald-650 bg-emerald-50 dark:bg-emerald-950/20 px-2 py-0.5 rounded-lg">{item.sales} Terjual</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Column 2: Top Shops/Sellers */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-sm space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-450 border-b border-slate-100 dark:border-slate-855 pb-2">Top Penjual / Toko</h4>
                <div className="space-y-3">
                  {users.filter(u => u.role === 'SELLER').slice(0, 5).map((u: any) => {
                    const shopName = u.sellerProfile?.shopName || `Toko ${u.username}`;
                    const sellerProducts = products.filter(p => p.sellerId === u.sellerProfile?.id);
                    const sellerProdIds = sellerProducts.map(p => p.id);
                    const salesCount = stats.topSelling
                      .filter((ts: any) => sellerProdIds.includes(ts.product.id))
                      .reduce((acc: number, cur: any) => acc + cur.sales, 0);

                    return (
                      <div key={u.id} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <div className="h-8 w-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-50 flex items-center justify-center font-bold text-[10px] uppercase">
                            {shopName.substring(0, 2)}
                          </div>
                          <div>
                            <p className="font-bold text-slate-750 dark:text-slate-200">{shopName}</p>
                            <p className="text-[10px] text-slate-400">@{u.username} ({sellerProducts.length} produk)</p>
                          </div>
                        </div>
                        <span className="text-[11px] font-extrabold text-blue-600 bg-blue-50 dark:bg-blue-950/20 px-2 py-0.5 rounded-lg">{salesCount} Produk Terjual</span>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* TAB 5: KELOLA TRANSAKSI */}
        {activeTab === 'transaksi' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm space-y-6 animate-fade-in">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 dark:border-slate-855 pb-3">
              <h3 className="text-sm font-bold text-slate-800 dark:text-white">Kelola Transaksi</h3>
              
              <div className="flex gap-1.5 overflow-x-auto pb-1 max-w-full">
                {['Semua', 'Pending', 'Menunggu Verifikasi', 'Diproses', 'Dikirim', 'Selesai', 'Dibatalkan'].map(st => (
                  <button
                    key={st}
                    onClick={() => setTxFilter(st)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer transition ${
                      txFilter === st
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-100'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-855 text-[10px] text-slate-450 uppercase font-bold">
                    <th className="py-2.5">ID Transaksi</th>
                    <th className="py-2.5">Tanggal</th>
                    <th className="py-2.5">Pelanggan</th>
                    <th className="py-2.5">Total Bayar</th>
                    <th className="py-2.5 text-center">Status</th>
                    <th className="py-2.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-855">
                  {transactions
                    .filter(tx => txFilter === 'Semua' || tx.paymentStatus === txFilter)
                    .map(tx => (
                      <tr key={tx.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/10">
                        <td className="py-3 font-bold text-slate-800 dark:text-slate-200">{tx.id}</td>
                        <td className="py-3 text-slate-500">
                          {new Date(tx.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </td>
                        <td className="py-3 text-slate-550 dark:text-slate-350">@{tx.user?.username}</td>
                        <td className="py-3 font-semibold text-slate-700 dark:text-slate-250">Rp {tx.total.toLocaleString('id-ID')}</td>
                        <td className="py-3 text-center">
                          <span className={`px-2.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                            tx.paymentStatus === 'Selesai' ? 'bg-emerald-100 text-emerald-700' :
                            tx.paymentStatus === 'Diproses' ? 'bg-blue-100 text-blue-700' :
                            tx.paymentStatus === 'Dikirim' ? 'bg-violet-100 text-violet-700' :
                            tx.paymentStatus === 'Dibatalkan' ? 'bg-rose-100 text-rose-700' :
                            'bg-amber-100 text-amber-700'
                          }`}>
                            {tx.paymentStatus}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <div className="flex justify-end items-center gap-1.5">
                            <button
                              onClick={() => {
                                setPreviewTx(tx);
                              }}
                              className="p-1 px-2 text-[10px] font-bold rounded-lg border border-slate-250 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 text-slate-700 dark:text-slate-300 transition cursor-pointer"
                            >
                              Detail
                            </button>
                            <select
                              value={tx.paymentStatus}
                              onChange={e => handleUpdateTxStatus(tx.id, e.target.value)}
                              className="bg-slate-50 dark:bg-slate-950 border border-slate-250 dark:border-slate-800 rounded px-1.5 py-1 text-[10px] font-semibold text-slate-700 dark:text-slate-300"
                            >
                              <option value="Pending">Pending</option>
                              <option value="Menunggu Verifikasi">Menunggu Verifikasi</option>
                              <option value="Diproses">Diproses</option>
                              <option value="Dikirim">Dikirim</option>
                              <option value="Selesai">Selesai</option>
                              <option value="Dibatalkan">Dibatalkan</option>
                            </select>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 6: KELOLA PRODUK */}
        {activeTab === 'produk' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm space-y-6 animate-fade-in">
            <h3 className="text-sm font-bold text-slate-800 dark:text-white border-b border-slate-100 dark:border-slate-850 pb-3">Kelola Produk</h3>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-850 text-[10px] text-slate-450 uppercase font-bold">
                    <th className="py-2.5">Nama Produk</th>
                    <th className="py-2.5">Kategori</th>
                    <th className="py-2.5">Harga</th>
                    <th className="py-2.5">Stok</th>
                    <th className="py-2.5">Toko/Penjual</th>
                    <th className="py-2.5">Status</th>
                    <th className="py-2.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                  {products.map(p => (
                    <tr key={p.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/10">
                      <td className="py-3 font-bold text-slate-800 dark:text-slate-250 flex items-center gap-2">
                        <div className="h-8 w-8 rounded-lg overflow-hidden shrink-0 border border-slate-100 dark:border-slate-800 bg-slate-50 flex items-center justify-center">
                          {p.images?.[0] ? (
                            <img src={p.images[0].url} alt={p.name} className="h-full w-full object-cover" />
                          ) : (
                            <ShoppingBag className="h-4 w-4 text-slate-400" />
                          )}
                        </div>
                        <span className="truncate max-w-[150px]" title={p.name}>{p.name}</span>
                      </td>
                      <td className="py-3 text-slate-500">{p.category?.name}</td>
                      <td className="py-3 font-semibold text-slate-700 dark:text-slate-250">Rp {p.price.toLocaleString('id-ID')}</td>
                      <td className="py-3 font-medium">{p.stock} pcs</td>
                      <td className="py-3 text-slate-500">{p.seller?.shopName}</td>
                      <td className="py-3">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                          p.status === 'aktif' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                        }`}>
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <div className="flex justify-end gap-1.5">
                          <button
                            onClick={() => {
                              setEditingProduct(p);
                              setProductForm({
                                name: p.name,
                                price: p.price,
                                stock: p.stock,
                                categoryId: p.categoryId,
                                description: p.description || ''
                              });
                            }}
                            className="p-1 px-2 text-[10px] font-bold rounded-lg border border-slate-250 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 text-slate-700 dark:text-slate-300 transition cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteProduct(p.id, p.name)}
                            className="p-1 px-2 text-[10px] font-bold rounded-lg border border-rose-250 hover:bg-rose-50 dark:hover:bg-rose-950/20 text-rose-600 transition cursor-pointer"
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 7: KELOLA STOK */}
        {activeTab === 'stok' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm space-y-6 animate-fade-in">
            <h3 className="text-sm font-bold text-slate-800 dark:text-white border-b border-slate-100 dark:border-slate-855 pb-3">Kelola Stok Produk</h3>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-855 text-[10px] text-slate-450 uppercase font-bold">
                    <th className="py-2.5">Nama Produk</th>
                    <th className="py-2.5">Kategori</th>
                    <th className="py-2.5">Stok Saat Ini</th>
                    <th className="py-2.5">Status Stok</th>
                    <th className="py-2.5 text-right">Ubah Stok</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-855">
                  {products.map(p => {
                    const isLowStock = p.stock <= 3;
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/10">
                        <td className="py-3 font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                          <span className="truncate max-w-[200px]" title={p.name}>{p.name}</span>
                        </td>
                        <td className="py-3 text-slate-500">{p.category?.name}</td>
                        <td className="py-3 font-semibold">
                          {editingStockId === p.id ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                min="0"
                                value={quickStockVal}
                                onChange={e => setQuickStockVal(parseInt(e.target.value) || 0)}
                                className="w-16 bg-slate-50 dark:bg-slate-950 border border-slate-250 dark:border-slate-800 rounded px-1.5 py-0.5 text-xs focus:outline-none text-center text-slate-850 dark:text-slate-200"
                              />
                              <button
                                onClick={() => handleQuickStockSave(p.id)}
                                className="p-1 text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20 rounded hover:bg-emerald-100 transition cursor-pointer"
                              >
                                <Check className="h-3 w-3" />
                              </button>
                              <button
                                onClick={() => setEditingStockId(null)}
                                className="p-1 text-rose-600 bg-rose-50 dark:bg-rose-950/20 rounded hover:bg-rose-100 transition cursor-pointer"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          ) : (
                            <span>{p.stock} pcs</span>
                          )}
                        </td>
                        <td className="py-3">
                          {isLowStock ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[9px] font-bold uppercase bg-amber-100 text-amber-700">
                              <AlertTriangle className="h-3 w-3" /> Stok Menipis
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[9px] font-bold uppercase bg-emerald-100 text-emerald-700">
                              Aman
                            </span>
                          )}
                        </td>
                        <td className="py-3 text-right">
                          {editingStockId !== p.id && (
                            <button
                              onClick={() => {
                                setEditingStockId(p.id);
                                setQuickStockVal(p.stock);
                              }}
                              className="text-[10px] font-bold border border-slate-250 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 px-2 py-1 rounded transition cursor-pointer text-slate-700 dark:text-slate-300"
                            >
                              Ubah Cepat
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 8: KELOLA KATEGORI */}
        {activeTab === 'kategori' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm space-y-6">
            <h3 className="text-sm font-bold text-slate-800 dark:text-white border-b border-slate-100 dark:border-slate-850 pb-3">Kelola Kategori Produk</h3>
            
            {/* Create Category Form */}
            <form onSubmit={handleCreateCategory} className="flex gap-2 items-center">
              <input
                type="text"
                required
                placeholder="Tambah kategori baru (contoh: Kerajinan)"
                value={newCategoryName}
                onChange={e => setNewCategoryName(e.target.value)}
                className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-250 dark:border-slate-800 rounded-2xl py-2.5 px-4 text-xs focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                disabled={loading || !newCategoryName.trim()}
                className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-450 text-white font-bold text-xs py-2.5 px-5 rounded-2xl transition cursor-pointer"
              >
                Tambah
              </button>
            </form>

            {/* Categories list */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-850 text-[10px] text-slate-450 uppercase font-bold">
                    <th className="py-2.5">Nama Kategori</th>
                    <th className="py-2.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                  {categories.map(c => (
                    <tr key={c.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/10">
                      <td className="py-3 font-semibold text-slate-700 dark:text-slate-200">{c.name}</td>
                      <td className="py-3 text-right">
                        <button
                          onClick={() => handleDeleteCategory(c.id)}
                          className="p-1 rounded hover:bg-rose-50 text-rose-600 transition cursor-pointer"
                          title="Hapus Kategori"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: BACKUP & SYSTEM PERFORMANCE MONITOR */}
        {activeTab === 'backup-monitor' && (
          <div className="space-y-6">
            
            {/* Backup Box */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-slate-800 dark:text-white border-b border-slate-100 dark:border-slate-850 pb-3 flex items-center gap-1.5">
                <Database className="h-4.5 w-4.5 text-emerald-600" /> Backup Data Database
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Buat salinan data lengkap database saat ini ke dalam format file JSON terkompresi. Salinan ini mencakup data pengguna, kategori, produk, transaksi, dan FAQ asisten AI.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  onClick={handleTriggerBackup}
                  disabled={loading}
                  className="bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs py-2.5 px-5 rounded-2xl transition cursor-pointer"
                >
                  Buat Salinan Backup
                </button>

                {backupInfo && (
                  <a
                    href={backupInfo.url}
                    download={backupInfo.filename}
                    className="inline-flex items-center justify-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2.5 px-5 rounded-2xl transition shadow-md cursor-pointer"
                  >
                    <ArrowDown className="h-4.5 w-4.5 animate-bounce" /> Unduh file JSON
                  </a>
                )}
              </div>
            </div>

            {/* Performance Monitoring Stats */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-slate-800 dark:text-white border-b border-slate-100 dark:border-slate-850 pb-3 flex items-center gap-1.5">
                <Activity className="h-4.5 w-4.5 text-emerald-600" /> Monitoring Kinerja Sistem
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                
                {/* CPU bar */}
                <div className="border border-slate-200 dark:border-slate-850 p-4 rounded-xl space-y-2">
                  <div className="flex justify-between items-center font-bold">
                    <span>Beban CPU</span>
                    <span className="text-emerald-600">{sysStats.cpu}%</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-950 rounded-full h-2 overflow-hidden">
                    <div className="bg-emerald-600 h-full transition-all duration-1000" style={{ width: `${sysStats.cpu}%` }} />
                  </div>
                </div>

                {/* Memory load */}
                <div className="border border-slate-200 dark:border-slate-850 p-4 rounded-xl space-y-2">
                  <div className="flex justify-between items-center font-bold">
                    <span>Penggunaan RAM</span>
                    <span className="text-blue-650">{sysStats.memory?.used} MB</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-950 rounded-full h-2 overflow-hidden">
                    <div className="bg-blue-650 h-full" style={{ width: '45%' }} />
                  </div>
                </div>

                {/* Disk capacity */}
                <div className="border border-slate-200 dark:border-slate-850 p-4 rounded-xl space-y-2">
                  <div className="flex justify-between items-center font-bold">
                    <span>Kapasitas Disk</span>
                    <span className="text-indigo-600">{sysStats.disk}%</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-950 rounded-full h-2 overflow-hidden">
                    <div className="bg-indigo-600 h-full" style={{ width: `${sysStats.disk}%` }} />
                  </div>
                </div>

              </div>

              {/* Extra technical info */}
              <div className="border border-slate-200 dark:border-slate-850 p-4 rounded-xl bg-slate-50 dark:bg-slate-950 text-[10px] text-slate-400 font-mono space-y-1">
                <p>System Uptime: {sysStats.uptime} seconds (~{(sysStats.uptime / 60).toFixed(1)} minutes)</p>
                <p>Active Websockets/HTTP Channels: {sysStats.activeSockets} channels open</p>
                <p>NodeRuntime Target Environment: Next.js Serverless Container (Windows V8 Node)</p>
              </div>
            </div>

          </div>
        )}

      </div>

      {/* Verification Preview Modal */}
      {previewImage && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-6 shadow-2xl relative animate-scale-in">
            <h3 className="text-sm font-bold text-slate-800 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2 mb-4">Bukti Transaksi Penuh</h3>
            
            <button
              onClick={() => setPreviewImage(null)}
              className="absolute top-6 right-6 p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 cursor-pointer"
            >
              <X className="h-4.5 w-4.5" />
            </button>
            
            <div className="rounded-2xl overflow-hidden bg-slate-50 dark:bg-slate-950 p-2 flex items-center justify-center border border-slate-200 dark:border-slate-800 max-h-96">
              <img src={previewImage} alt="Receipt Full size" className="max-h-90 object-contain rounded-xl" />
            </div>
          </div>
        </div>
      )}

      {/* Create User Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-6 shadow-2xl relative animate-scale-in">
            <h3 className="text-sm font-bold text-slate-800 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2 mb-4">
              Tambah Pengguna Baru
            </h3>
            
            <button
              onClick={() => setIsCreateModalOpen(false)}
              className="absolute top-6 right-6 p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 cursor-pointer"
            >
              <X className="h-4.5 w-4.5" />
            </button>
            
            <form onSubmit={handleCreateUser} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-450 uppercase tracking-wider">Username</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: budiseller"
                  value={newUserData.username}
                  onChange={e => setNewUserData({ ...newUserData, username: e.target.value.trim() })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-4 text-xs focus:outline-none focus:border-emerald-500 text-slate-800 dark:text-slate-200"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-450 uppercase tracking-wider">Email</label>
                <input
                  type="email"
                  required
                  placeholder="Contoh: budi@gmail.com"
                  value={newUserData.email}
                  onChange={e => setNewUserData({ ...newUserData, email: e.target.value.trim() })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-4 text-xs focus:outline-none focus:border-emerald-500 text-slate-800 dark:text-slate-200"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-450 uppercase tracking-wider">Password</label>
                <input
                  type="password"
                  required
                  placeholder="Minimal 6 karakter"
                  value={newUserData.password || ''}
                  onChange={e => setNewUserData({ ...newUserData, password: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-4 text-xs focus:outline-none focus:border-emerald-500 text-slate-800 dark:text-slate-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-450 uppercase tracking-wider">Role</label>
                  <select
                    value={newUserData.role}
                    onChange={e => setNewUserData({ ...newUserData, role: e.target.value as Role })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-3 text-xs focus:outline-none focus:border-emerald-500 text-slate-800 dark:text-slate-200"
                  >
                    <option value="CUSTOMER">CUSTOMER</option>
                    <option value="SELLER">SELLER</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-450 uppercase tracking-wider">Status</label>
                  <select
                    value={newUserData.status}
                    onChange={e => setNewUserData({ ...newUserData, status: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-3 text-xs focus:outline-none focus:border-emerald-500 text-slate-800 dark:text-slate-200"
                  >
                    <option value="aktif">Aktif</option>
                    <option value="nonaktif">Nonaktif</option>
                  </select>
                </div>
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-450 text-white font-bold text-xs py-2.5 px-5 rounded-2xl transition cursor-pointer shadow-sm"
                >
                  Tambah Pengguna
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-6 shadow-2xl relative animate-scale-in">
            <h3 className="text-sm font-bold text-slate-800 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2 mb-4">
              Edit Informasi Pengguna
            </h3>
            
            <button
              onClick={() => {
                setIsEditModalOpen(false);
                setEditingUserId(null);
              }}
              className="absolute top-6 right-6 p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 cursor-pointer"
            >
              <X className="h-4.5 w-4.5" />
            </button>
            
            <form onSubmit={handleEditUser} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-450 uppercase tracking-wider">Username</label>
                <input
                  type="text"
                  required
                  value={editUserData.username}
                  onChange={e => setEditUserData({ ...editUserData, username: e.target.value.trim() })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-4 text-xs focus:outline-none focus:border-emerald-500 text-slate-800 dark:text-slate-200"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-450 uppercase tracking-wider">Email</label>
                <input
                  type="email"
                  required
                  value={editUserData.email}
                  onChange={e => setEditUserData({ ...editUserData, email: e.target.value.trim() })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-4 text-xs focus:outline-none focus:border-emerald-500 text-slate-800 dark:text-slate-200"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-450 uppercase tracking-wider">Password Baru</label>
                <input
                  type="password"
                  placeholder="Kosongkan jika tidak ingin mengubah password"
                  value={editUserData.password || ''}
                  onChange={e => setEditUserData({ ...editUserData, password: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-4 text-xs focus:outline-none focus:border-emerald-500 text-slate-800 dark:text-slate-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-450 uppercase tracking-wider">Role</label>
                  <select
                    value={editUserData.role}
                    onChange={e => setEditUserData({ ...editUserData, role: e.target.value as Role })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-3 text-xs focus:outline-none focus:border-emerald-500 text-slate-800 dark:text-slate-200"
                  >
                    <option value="CUSTOMER">CUSTOMER</option>
                    <option value="SELLER">SELLER</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-450 uppercase tracking-wider">Status</label>
                  <select
                    value={editUserData.status}
                    onChange={e => setEditUserData({ ...editUserData, status: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-3 text-xs focus:outline-none focus:border-emerald-500 text-slate-800 dark:text-slate-200"
                  >
                    <option value="aktif">Aktif</option>
                    <option value="nonaktif">Nonaktif</option>
                  </select>
                </div>
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditModalOpen(false);
                    setEditingUserId(null);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-705 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-450 text-white font-bold text-xs py-2.5 px-5 rounded-2xl transition cursor-pointer shadow-sm"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Product Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-6 shadow-2xl relative animate-scale-in">
            <h3 className="text-sm font-bold text-slate-800 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2 mb-4">
              Edit Informasi Produk
            </h3>
            
            <button
              onClick={() => setEditingProduct(null)}
              className="absolute top-6 right-6 p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 cursor-pointer"
            >
              <X className="h-4.5 w-4.5" />
            </button>
            
            <form onSubmit={handleEditProductSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-450 uppercase tracking-wider">Nama Produk</label>
                <input
                  type="text"
                  required
                  value={productForm.name}
                  onChange={e => setProductForm({ ...productForm, name: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-4 text-xs focus:outline-none focus:border-emerald-500 text-slate-800 dark:text-slate-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-450 uppercase tracking-wider">Harga (Rp)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={productForm.price}
                    onChange={e => setProductForm({ ...productForm, price: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-4 text-xs focus:outline-none focus:border-emerald-500 text-slate-800 dark:text-slate-200"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-450 uppercase tracking-wider">Stok</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={productForm.stock}
                    onChange={e => setProductForm({ ...productForm, stock: parseInt(e.target.value) || 0 })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-4 text-xs focus:outline-none focus:border-emerald-500 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-450 uppercase tracking-wider">Kategori</label>
                <select
                  value={productForm.categoryId}
                  onChange={e => setProductForm({ ...productForm, categoryId: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-3 text-xs focus:outline-none focus:border-emerald-500 text-slate-800 dark:text-slate-200"
                >
                  <option value="" disabled>Pilih Kategori</option>
                  {categories.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-450 uppercase tracking-wider">Deskripsi</label>
                <textarea
                  value={productForm.description}
                  onChange={e => setProductForm({ ...productForm, description: e.target.value })}
                  rows={3}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl py-2.5 px-4 text-xs focus:outline-none focus:border-emerald-500 text-slate-800 dark:text-slate-200 resize-none"
                />
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-450 text-white font-bold text-xs py-2.5 px-5 rounded-2xl transition cursor-pointer shadow-sm"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Transaction Detail Modal */}
      {previewTx && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-6 shadow-2xl relative animate-scale-in">
            <h3 className="text-sm font-bold text-slate-800 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2 mb-4">
              Detail Transaksi {previewTx.id}
            </h3>
            
            <button
              onClick={() => setPreviewTx(null)}
              className="absolute top-6 right-6 p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 cursor-pointer"
            >
              <X className="h-4.5 w-4.5" />
            </button>
            
            <div className="space-y-4 max-h-[350px] overflow-y-auto pr-1">
              {/* Shipping Information */}
              <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-105 dark:border-slate-855 text-xs space-y-1.5 text-slate-600 dark:text-slate-400">
                <p><span className="font-semibold text-slate-800 dark:text-white">Pelanggan:</span> @{previewTx.user?.username} ({previewTx.user?.email})</p>
                <p><span className="font-semibold text-slate-800 dark:text-white">Penerima & Telp:</span> {previewTx.phone}</p>
                <p><span className="font-semibold text-slate-800 dark:text-white">Alamat Kirim:</span> {previewTx.shippingAddress}, Kode Pos {previewTx.postalCode}</p>
                <p><span className="font-semibold text-slate-800 dark:text-white">Metode Bayar:</span> {previewTx.paymentMethod}</p>
              </div>

              {/* Items List */}
              <div className="space-y-2">
                <p className="text-[10px] font-bold text-slate-450 uppercase tracking-wider">Daftar Produk ({previewTx.items?.length || 0})</p>
                <div className="divide-y divide-slate-100 dark:divide-slate-850">
                  {previewTx.items?.map((item: any) => (
                    <div key={item.id} className="py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold text-slate-850 dark:text-slate-200">{item.product?.name}</p>
                        <p className="text-[10px] text-slate-400">Rp {item.price.toLocaleString('id-ID')} &times; {item.quantity}</p>
                      </div>
                      <span className="font-semibold text-slate-700 dark:text-slate-350">Rp {(item.price * item.quantity).toLocaleString('id-ID')}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Summary prices */}
              <div className="border-t border-slate-100 dark:border-slate-800 pt-3 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Subtotal</span>
                  <span className="font-medium text-slate-700 dark:text-slate-300">Rp {previewTx.subtotal.toLocaleString('id-ID')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Ongkos Kirim</span>
                  <span className="font-medium text-slate-700 dark:text-slate-300">Rp {previewTx.shippingFee.toLocaleString('id-ID')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Biaya Layanan</span>
                  <span className="font-medium text-slate-700 dark:text-slate-300">Rp {previewTx.serviceFee.toLocaleString('id-ID')}</span>
                </div>
                {previewTx.discount > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Diskon (Free Ongkir)</span>
                    <span>-Rp {previewTx.discount.toLocaleString('id-ID')}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-100 dark:border-slate-800 pt-2 font-bold text-slate-850 dark:text-white text-sm">
                  <span>Total Transaksi</span>
                  <span>Rp {previewTx.total.toLocaleString('id-ID')}</span>
                </div>
              </div>
            </div>
            
            <div className="border-t border-slate-100 dark:border-slate-800 pt-4 flex justify-end">
              <button
                onClick={() => setPreviewTx(null)}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2 px-5 rounded-xl transition cursor-pointer"
              >
                Tutup Detail
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Confirm Modal */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText={confirmModal.confirmText}
        cancelText={confirmModal.cancelText}
        type={confirmModal.type}
        onConfirm={confirmModal.action}
        onCancel={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}
