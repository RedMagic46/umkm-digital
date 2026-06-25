'use client';

import React, { useState, useRef } from 'react';
import { Upload, X, ShieldCheck, Loader2, FileImage } from 'lucide-react';
import { uploadPaymentProofAction } from '@/app/actions/payment';
import { useToast } from '@/components/Toast';
import { useRouter } from 'next/navigation';

interface UploadProofClientProps {
  transactionId: string;
  total: number;
}

export default function UploadProofClient({ transactionId, total }: UploadProofClientProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [image, setImage] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast('Ukuran file maksimal 2MB.', 'error');
      return;
    }

    // Validate file type (image only)
    if (!file.type.startsWith('image/')) {
      toast('Format file harus berupa gambar (JPG, PNG, WEBP).', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setImage(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleClearImage = () => {
    setImage('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!image) {
      toast('Pilih atau seret gambar bukti pembayaran.', 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await uploadPaymentProofAction(transactionId, image);
      if (res.success) {
        toast('Bukti pembayaran diunggah! Sedang diverifikasi admin.', 'success');
        router.push('/riwayat-transaksi');
        router.refresh();
      } else {
        toast(res.message || 'Gagal mengunggah bukti pembayaran.', 'error');
      }
    } catch {
      toast('Terjadi kesalahan jaringan.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm space-y-6">
      
      {/* Bill Overview */}
      <div className="text-center bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-850">
        <p className="text-[10px] text-slate-400 uppercase font-bold">Total Pembayaran</p>
        <p className="text-lg font-extrabold text-slate-900 dark:text-white">Rp {total.toLocaleString('id-ID')}</p>
        <p className="text-[9px] text-slate-400">Kode Transaksi: {transactionId}</p>
      </div>

      {/* Upload Box Container */}
      <div className="space-y-2">
        <label className="text-xs font-bold text-slate-500">Unggah Struk Transfer</label>

        {image ? (
          /* Preview screen */
          <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 max-h-64 flex items-center justify-center p-2 select-none group">
            <img src={image} alt="Bukti Transfer Preview" className="max-h-60 rounded-xl object-contain" />
            <button
              type="button"
              onClick={handleClearImage}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-slate-950/80 text-white hover:bg-slate-950 transition cursor-pointer"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
        ) : (
          /* Uploader zone */
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-slate-300 dark:border-slate-800 hover:border-emerald-500 rounded-2xl p-8 flex flex-col items-center justify-center space-y-3 cursor-pointer bg-slate-50/50 dark:bg-slate-950/30 hover:bg-emerald-50/10 dark:hover:bg-emerald-950/5 transition duration-200 text-center"
          >
            <div className="h-12 w-12 rounded-full bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 flex items-center justify-center">
              <Upload className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Klik untuk cari gambar struk transfer</p>
              <p className="text-[10px] text-slate-400 mt-1">Hanya mendukung format PNG, JPG, JPEG atau WEBP (Maksimal 2MB).</p>
            </div>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/*"
              className="hidden"
            />
          </div>
        )}
      </div>

      <div className="flex gap-2 items-center bg-blue-50 dark:bg-blue-950/10 border border-blue-200 dark:border-blue-900/20 p-3.5 rounded-xl text-left text-xs text-blue-700 dark:text-blue-400 leading-normal">
        <FileImage className="h-5 w-5 shrink-0" />
        <p>Unggah bukti transfer yang menampilkan **nama pengirim**, **rekening tujuan**, dan **nominal transfer** dengan jelas.</p>
      </div>

      {/* Action Submit */}
      <button
        type="submit"
        disabled={loading || !image}
        className="w-full flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-400 text-white font-bold text-xs py-3 rounded-2xl transition shadow-md cursor-pointer"
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <>
            <ShieldCheck className="h-4 w-4" /> Kirim Bukti Transfer
          </>
        )}
      </button>

    </form>
  );
}
