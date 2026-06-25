'use server';

import prisma from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { revalidatePath } from 'next/cache';

export async function getNotifications() {
  const session = await getSession();
  if (!session) return { success: false, message: 'Unauthorized', notifications: [] };

  try {
    const notifications = await prisma.notification.findMany({
      where: {
        userId: session.id
      },
      orderBy: { date: 'desc' }
    });

    return { success: true, notifications };
  } catch (error: any) {
    console.error('Get notifications error:', error);
    return { success: false, message: error.message || 'Gagal memuat notifikasi.', notifications: [] };
  }
}

export async function markNotificationAsReadAction(id: string) {
  const session = await getSession();
  if (!session) return { success: false, message: 'Unauthorized' };

  try {
    const notification = await prisma.notification.findUnique({
      where: { id }
    });

    if (!notification || notification.userId !== session.id) {
      return { success: false, message: 'Notifikasi tidak ditemukan.' };
    }

    await prisma.notification.update({
      where: { id },
      data: { read: true }
    });

    revalidatePath('/notifikasi');
    revalidatePath('/dashboard-pembeli');
    revalidatePath('/dashboard-penjual');
    revalidatePath('/dashboard-admin');
    return { success: true };
  } catch (error: any) {
    console.error('Mark notification read error:', error);
    return { success: false, message: error.message || 'Gagal memperbarui notifikasi.' };
  }
}

export async function markAllNotificationsAsReadAction() {
  const session = await getSession();
  if (!session) return { success: false, message: 'Unauthorized' };

  try {
    await prisma.notification.updateMany({
      where: {
        userId: session.id,
        read: false
      },
      data: { read: true }
    });

    revalidatePath('/notifikasi');
    revalidatePath('/dashboard-pembeli');
    revalidatePath('/dashboard-penjual');
    revalidatePath('/dashboard-admin');
    return { success: true };
  } catch (error: any) {
    console.error('Mark all notifications read error:', error);
    return { success: false, message: error.message || 'Gagal memperbarui notifikasi.' };
  }
}
