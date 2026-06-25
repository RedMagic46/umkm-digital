import React from 'react';
import { getNotifications } from '@/app/actions/notification';
import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import NotificationsPageClient from '@/components/NotificationsPageClient';

export default async function NotificationsPage() {
  const session = await getSession();
  
  if (!session) {
    redirect('/login');
  }

  const res = await getNotifications();
  const notifications = res.success ? res.notifications || [] : [];

  return (
    <div className="w-full">
      <NotificationsPageClient initialNotifications={notifications} />
    </div>
  );
}
