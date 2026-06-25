'use client';

import React from 'react';
import { X, AlertTriangle, HelpCircle } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
  confirmText?: string;
  cancelText?: string;
  type?: 'danger' | 'warning' | 'info';
  loading?: boolean;
}

export default function ConfirmModal({
  isOpen,
  title,
  message,
  onConfirm,
  onCancel,
  confirmText = 'Konfirmasi',
  cancelText = 'Batal',
  type = 'warning',
  loading = false
}: ConfirmModalProps) {
  if (!isOpen) return null;

  const getTypeStyles = () => {
    switch (type) {
      case 'danger':
        return {
          icon: <AlertTriangle className="h-6 w-6 text-rose-600 dark:text-rose-450" />,
          iconBg: 'bg-rose-50 dark:bg-rose-950/30',
          btn: 'bg-rose-600 hover:bg-rose-500 focus:ring-rose-500'
        };
      case 'warning':
        return {
          icon: <AlertTriangle className="h-6 w-6 text-amber-600 dark:text-amber-450" />,
          iconBg: 'bg-amber-50 dark:bg-amber-950/30',
          btn: 'bg-amber-600 hover:bg-amber-500 focus:ring-amber-500'
        };
      case 'info':
      default:
        return {
          icon: <HelpCircle className="h-6 w-6 text-emerald-600 dark:text-emerald-450" />,
          iconBg: 'bg-emerald-50 dark:bg-emerald-950/30',
          btn: 'bg-emerald-600 hover:bg-emerald-500 focus:ring-emerald-500'
        };
    }
  };

  const styles = getTypeStyles();

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-sm w-full p-6 shadow-2xl relative animate-scale-in">
        
        {/* Close Button */}
        <button
          onClick={onCancel}
          disabled={loading}
          className="absolute top-5 right-5 p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 dark:text-slate-500 transition cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Modal Content */}
        <div className="flex flex-col items-center text-center space-y-4 pt-2">
          <div className={`p-3 rounded-2xl ${styles.iconBg}`}>
            {styles.icon}
          </div>
          
          <div className="space-y-1.5">
            <h3 className="text-sm font-bold text-slate-800 dark:text-white">
              {title}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed px-2">
              {message}
            </p>
          </div>
        </div>

        {/* Actions Button */}
        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-850 text-slate-700 dark:text-slate-350 text-xs font-semibold py-2.5 rounded-2xl transition cursor-pointer"
          >
            {cancelText}
          </button>
          
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`flex-1 text-white text-xs font-bold py-2.5 rounded-2xl transition cursor-pointer shadow-sm disabled:opacity-50 disabled:cursor-not-allowed ${styles.btn}`}
          >
            {loading ? 'Memproses...' : confirmText}
          </button>
        </div>

      </div>
    </div>
  );
}
