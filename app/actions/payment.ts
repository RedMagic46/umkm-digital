'use server';

import prisma from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { Role } from '@prisma/client';
import { revalidatePath } from 'next/cache';

export async function uploadPaymentProofAction(transactionId: string, base64Image: string) {
  const session = await getSession();
  if (!session || session.role !== Role.CUSTOMER) {
    return { success: false, message: 'Unauthorized' };
  }

  if (!base64Image) {
    return { success: false, message: 'Bukti pembayaran wajib diunggah.' };
  }

  try {
    const transaction = await prisma.transaction.findUnique({
      where: { id: transactionId }
    });

    if (!transaction || transaction.userId !== session.id) {
      return { success: false, message: 'Transaksi tidak ditemukan.' };
    }

    await prisma.$transaction(async (tx) => {
      // Create or update Payment
      const payment = await tx.payment.upsert({
        where: { transactionId },
        update: {
          amount: transaction.total,
          status: 'Pending'
        },
        create: {
          transactionId,
          amount: transaction.total,
          status: 'Pending'
        }
      });

      // Create or update PaymentProof
      await tx.paymentProof.upsert({
        where: { paymentId: payment.id },
        update: {
          imageUrl: base64Image,
          uploadedAt: new Date()
        },
        create: {
          paymentId: payment.id,
          imageUrl: base64Image
        }
      });

      // Update Transaction status to 'Menunggu Verifikasi'
      await tx.transaction.update({
        where: { id: transactionId },
        data: {
          paymentStatus: 'Menunggu Verifikasi',
          proofImage: base64Image
        }
      });

      // Notify customer
      await tx.notification.create({
        data: {
          userId: session.id,
          title: 'Pembayaran Sedang Diverifikasi',
          desc: `Bukti transfer untuk pesanan ${transactionId} telah diunggah dan sedang diperiksa oleh admin.`,
          category: 'transaksi',
          iconColor: '#f59e0b',
          iconSvg: '<path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"></path><path d="M12 6v6l4 2"></path>'
        }
      });

      // Notify Admin
      const admins = await tx.user.findMany({
        where: { role: Role.ADMIN }
      });

      for (const admin of admins) {
        await tx.notification.create({
          data: {
            userId: admin.id,
            title: 'Verifikasi Pembayaran Baru',
            desc: `Pembeli @${session.username} mengunggah bukti pembayaran untuk transaksi ${transactionId}.`,
            category: 'sistem',
            iconColor: '#3b82f6',
            iconSvg: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><circle cx="12" cy="11" r="1"></circle><line x1="12" y1="11" x2="12" y2="14"></line>'
          }
        });
      }
    });

    revalidatePath(`/riwayat-transaksi`);
    revalidatePath(`/dashboard-pembeli`);
    return { success: true, message: 'Bukti pembayaran berhasil diunggah.' };
  } catch (error: any) {
    console.error('Upload proof error:', error);
    return { success: false, message: `Gagal mengunggah bukti: ${error.message || error}` };
  }
}

export async function verifyPaymentAction(transactionId: string, isApproved: boolean) {
  const session = await getSession();
  if (!session || session.role !== Role.ADMIN) {
    return { success: false, message: 'Unauthorized: Hanya admin yang dapat memverifikasi pembayaran.' };
  }

  try {
    const transaction = await prisma.transaction.findUnique({
      where: { id: transactionId },
      include: {
        payment: true
      }
    });

    if (!transaction || !transaction.payment) {
      return { success: false, message: 'Data pembayaran tidak ditemukan.' };
    }

    const newPaymentStatus = isApproved ? 'Verified' : 'Rejected';
    const newTransactionStatus = isApproved ? 'Diproses' : 'Pending';

    await prisma.$transaction(async (tx) => {
      // 1. Update Payment status
      await tx.payment.update({
        where: { id: transaction.payment!.id },
        data: { status: newPaymentStatus }
      });

      // 2. Update Transaction status
      await tx.transaction.update({
        where: { id: transactionId },
        data: {
          paymentStatus: newTransactionStatus,
          // If rejected, clear the proof image so they can re-upload
          proofImage: isApproved ? transaction.proofImage : null
        }
      });

      // 3. Notify Customer
      const notifTitle = isApproved ? 'Pembayaran Berhasil Diverifikasi' : 'Pembayaran Ditolak';
      const notifDesc = isApproved 
        ? `Pembayaran untuk pesanan ${transactionId} telah disetujui! Barang siap dikemas oleh penjual.`
        : `Bukti transfer untuk pesanan ${transactionId} ditolak oleh admin. Silakan unggah bukti transfer yang valid.`;
      const iconColor = isApproved ? '#10b981' : '#ef4444';
      const iconSvg = isApproved
        ? '<polyline points="20 6 9 17 4 12"></polyline>'
        : '<circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line>';

      await tx.notification.create({
        data: {
          userId: transaction.userId,
          title: notifTitle,
          desc: notifDesc,
          category: 'transaksi',
          iconColor,
          iconSvg
        }
      });
    });

    revalidatePath(`/dashboard-admin`);
    return { success: true, message: `Pembayaran berhasil di-${isApproved ? 'verifikasi' : 'tolak'}.` };
  } catch (error: any) {
    console.error('Verify payment error:', error);
    return { success: false, message: `Gagal memverifikasi pembayaran: ${error.message || error}` };
  }
}
