'use client';

import React, { useEffect, useState } from 'react';
import { Calendar, Bell, ShieldAlert, Sparkles, MessageSquare, Check, Loader2 } from 'lucide-react';
import { markAllNotificationsAsReadAction, markNotificationAsReadAction } from '@/app/actions/notification';
import { useRouter } from 'next/navigation';

interface NotificationsPageClientProps {
  initialNotifications: any[];
}

export default function NotificationsPageClient({ initialNotifications }: NotificationsPageClientProps) {
  const router = useRouter();

  const [notifications, setNotifications] = useState(initialNotifications);
  const [loading, setLoading] = useState(false);

  // Automatically mark all as read on mount
  useEffect(() => {
    const markAllRead = async () => {
      const unreadCount = notifications.filter(n => !n.read).length;
      if (unreadCount > 0) {
        try {
          const res = await markAllNotificationsAsReadAction();
          if (res.success) {
            setNotifications(prev => prev.map(n => ({ ...n, read: true })));
            router.refresh(); // Sync layout Navbar notification counts
          }
        } catch (e) {
          console.error(e);
        }
      }
    };

    markAllRead();
  }, [notifications, router]);

  const handleMarkSingleRead = async (id: string) => {
    setLoading(true);
    try {
      const res = await markNotificationAsReadAction(id);
      if (res.success) {
        setNotifications(prev =>
          prev.map(n => (n.id === id ? { ...n, read: true } : n))
        );
        router.refresh();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (notifications.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl space-y-4 max-w-lg mx-auto">
        <span className="text-5xl">🔔</span>
        <h2 className="text-lg font-bold text-slate-800 dark:text-white">Kotak Masuk Kosong</h2>
        <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
          Saat ini Anda tidak memiliki notifikasi atau pesan masuk sistem.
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

  const getCategoryIcon = (category: string, iconColor?: string | null) => {
    const color = iconColor || '#3b82f6';
    const classes = {
      transaksi: <Bell className="h-5 w-5" style={{ color }} />,
      stok: <ShieldAlert className="h-5 w-5" style={{ color }} />,
      promo: <Sparkles className="h-5 w-5" style={{ color }} />,
      sistem: <MessageSquare className="h-5 w-5" style={{ color }} />
    };

    return classes[category as keyof typeof classes] || <Bell className="h-5 w-5" style={{ color }} />;
  };

  const getCategoryBg = (category: string) => {
    const classes = {
      transaksi: 'bg-emerald-50 dark:bg-emerald-950/20',
      stok: 'bg-rose-50 dark:bg-rose-950/20',
      promo: 'bg-amber-50 dark:bg-amber-950/20',
      sistem: 'bg-blue-50 dark:bg-blue-950/20'
    };
    return classes[category as keyof typeof classes] || 'bg-slate-50 dark:bg-slate-905/20';
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto animate-fade-in pb-12">
      <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
        <h1 className="text-lg font-extrabold text-slate-800 dark:text-white">Kotak Masuk Notifikasi</h1>
        <span className="text-xs text-slate-400 font-medium">
          {notifications.filter(n => !n.read).length} Baru
        </span>
      </div>

      <div className="space-y-4">
        {notifications.map(notif => (
          <div
            key={notif.id}
            className={`bg-white dark:bg-slate-900 border ${
              notif.read ? 'border-slate-200 dark:border-slate-800' : 'border-emerald-500 shadow-md shadow-emerald-500/5'
            } p-4 rounded-2xl flex gap-4 items-start relative`}
          >
            {/* Category Icon */}
            <div className={`h-10 w-10 rounded-full flex items-center justify-center shrink-0 ${getCategoryBg(notif.category)}`}>
              {getCategoryIcon(notif.category, notif.iconColor)}
            </div>

            {/* Content */}
            <div className="flex-1 space-y-1">
              <div className="flex justify-between items-start gap-4">
                <h4 className="text-xs font-bold text-slate-800 dark:text-white leading-normal pr-4">
                  {notif.title}
                </h4>
                <div className="flex items-center gap-1.5 text-[9px] text-slate-450 font-medium shrink-0 pt-0.5">
                  <Calendar className="h-3 w-3" />
                  <span>{new Date(notif.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</span>
                </div>
              </div>
              <p className="text-xs leading-relaxed text-slate-550 dark:text-slate-350 pr-4">
                {notif.desc}
              </p>
            </div>

            {/* Read Button inline if not read */}
            {!notif.read && (
              <button
                onClick={() => handleMarkSingleRead(notif.id)}
                disabled={loading}
                className="absolute right-4 bottom-4 p-1 rounded-full bg-emerald-50 dark:bg-emerald-950/20 hover:bg-emerald-100 text-emerald-600 cursor-pointer"
                title="Tandai telah dibaca"
              >
                {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// Small helper import to prevent TypeScript error in client file
import Link from 'next/link';
