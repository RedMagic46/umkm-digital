'use server';

import prisma from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { Role } from '@prisma/client';
import { revalidatePath } from 'next/cache';

export async function createTransactionAction(formData: FormData) {
  const session = await getSession();
  if (!session || session.role !== Role.CUSTOMER) {
    return { success: false, message: 'Unauthorized' };
  }

  const shippingAddress = formData.get('shippingAddress')?.toString().trim();
  const postalCode = formData.get('postalCode')?.toString().trim();
  const phone = formData.get('phone')?.toString().trim();
  const paymentMethod = formData.get('paymentMethod')?.toString() || 'QRIS';

  if (!shippingAddress || !postalCode || !phone) {
    return { success: false, message: 'Alamat pengiriman, kode pos, dan nomor telepon wajib diisi.' };
  }

  try {
    // Get cart
    const cart = await prisma.cart.findUnique({
      where: { userId: session.id },
      include: {
        items: {
          include: {
            product: true
          }
        }
      }
    });

    if (!cart || cart.items.length === 0) {
      return { success: false, message: 'Keranjang belanja Anda kosong.' };
    }

    // Check stock & calculate subtotal
    let subtotal = 0;
    for (const item of cart.items) {
      if (item.product.stock < item.quantity) {
        return { success: false, message: `Stok produk "${item.product.name}" tidak cukup. Tersedia: ${item.product.stock}` };
      }
      subtotal += item.product.price * item.quantity;
    }

    // Standard fee calculation
    const shippingFee = 15000; // Flat shipping fee Rp 15.000
    const serviceFee = 2000; // Application service fee Rp 2.000
    const discount = subtotal >= 200000 ? 15000 : 0; // Discount if total >= Rp 200.000 (frees shipping fee)
    const total = subtotal + shippingFee + serviceFee - discount;

    const transactionId = `TX-${Date.now()}`;

    // Perform database transaction
    await prisma.$transaction(async (tx) => {
      // 1. Create Transaction
      await tx.transaction.create({
        data: {
          id: transactionId,
          userId: session.id,
          subtotal,
          shippingFee,
          serviceFee,
          discount,
          total,
          shippingAddress,
          postalCode,
          phone,
          paymentMethod,
          paymentStatus: 'Pending',
          items: {
            create: cart.items.map(item => ({
              productId: item.productId,
              quantity: item.quantity,
              price: item.product.price
            }))
          }
        }
      });

      // 2. Decrement stock for products
      for (const item of cart.items) {
        const newStock = Math.max(0, item.product.stock - item.quantity);
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: newStock }
        });

        // 2b. Notify Seller if stock is running low (<= 3 items)
        if (newStock <= 3) {
          // Get seller user id
          const sellerProfile = await tx.sellerProfile.findUnique({
            where: { id: item.product.sellerId }
          });
          if (sellerProfile) {
            await tx.notification.create({
              data: {
                userId: sellerProfile.userId,
                title: 'Stok Produk Hampir Habis!',
                desc: `Stok produk "${item.product.name}" tersisa ${newStock} item. Silakan kelola stok Anda.`,
                category: 'stok',
                iconColor: '#ef4444',
                iconSvg: '<path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>'
              }
            });
          }
        }
      }

      // 3. Clear CartItems
      await tx.cartItem.deleteMany({
        where: { cartId: cart.id }
      });

      // 4. Create Notification for Customer
      await tx.notification.create({
        data: {
          userId: session.id,
          title: 'Pesanan Berhasil Dibuat',
          desc: `Pesanan ${transactionId} sebesar Rp ${total.toLocaleString('id-ID')} sedang menunggu pembayaran.`,
          category: 'transaksi',
          iconColor: '#0f5927',
          iconSvg: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline>'
        }
      });
    });

    revalidatePath('/riwayat-transaksi');
    revalidatePath('/keranjang');
    return { success: true, transactionId, message: 'Pesanan berhasil dibuat.' };
  } catch (error: any) {
    console.error('Create transaction error:', error);
    return { success: false, message: `Gagal membuat pesanan: ${error.message || error}` };
  }
}

export async function getTransactions() {
  const session = await getSession();
  if (!session) return { success: false, message: 'Unauthorized', transactions: [] };

  try {
    let transactions = [];

    if (session.role === Role.ADMIN) {
      // Admin lists all transactions
      transactions = await prisma.transaction.findMany({
        include: {
          user: true,
          items: {
            include: {
              product: true
            }
          }
        },
        orderBy: { date: 'desc' }
      });
    } else if (session.role === Role.SELLER) {
      // Seller lists transactions containing their products
      const sellerProfile = await prisma.sellerProfile.findUnique({
        where: { userId: session.id }
      });

      if (!sellerProfile) {
        return { success: false, message: 'Profil Penjual tidak ditemukan.', transactions: [] };
      }

      transactions = await prisma.transaction.findMany({
        where: {
          items: {
            some: {
              product: {
                sellerId: sellerProfile.id
              }
            }
          }
        },
        include: {
          user: true,
          items: {
            where: {
              product: {
                sellerId: sellerProfile.id
              }
            },
            include: {
              product: true
            }
          }
        },
        orderBy: { date: 'desc' }
      });
    } else {
      // Customer lists their own transactions
      transactions = await prisma.transaction.findMany({
        where: { userId: session.id },
        include: {
          items: {
            include: {
              product: true
            }
          }
        },
        orderBy: { date: 'desc' }
      });
    }

    return { success: true, transactions };
  } catch (error: any) {
    console.error('Get transactions error:', error);
    return { success: false, message: error.message || 'Gagal memuat transaksi.', transactions: [] };
  }
}

export async function getTransactionById(id: string) {
  const session = await getSession();
  if (!session) return { success: false, message: 'Unauthorized', transaction: null };

  try {
    const transaction = await prisma.transaction.findUnique({
      where: { id },
      include: {
        user: {
          include: {
            customerProfile: true
          }
        },
        items: {
          include: {
            product: {
              include: {
                seller: true
              }
            }
          }
        },
        payment: {
          include: {
            proof: true
          }
        }
      }
    });

    if (!transaction) {
      return { success: false, message: 'Transaksi tidak ditemukan.', transaction: null };
    }

    // Role-based validation
    if (session.role === Role.CUSTOMER && transaction.userId !== session.id) {
      return { success: false, message: 'Forbidden', transaction: null };
    }

    if (session.role === Role.SELLER) {
      // Verify transaction contains seller's products
      const sellerProfile = await prisma.sellerProfile.findUnique({
        where: { userId: session.id }
      });
      const hasSellerProduct = transaction.items.some(
        item => item.product.sellerId === sellerProfile?.id
      );
      if (!hasSellerProduct) {
        return { success: false, message: 'Forbidden', transaction: null };
      }
    }

    return { success: true, transaction };
  } catch (error: any) {
    console.error('Get transaction details error:', error);
    return { success: false, message: error.message || 'Gagal memuat detail transaksi.', transaction: null };
  }
}

export async function updateTransactionStatusAction(transactionId: string, status: string) {
  const session = await getSession();
  if (!session) return { success: false, message: 'Unauthorized' };

  try {
    const transaction = await prisma.transaction.findUnique({
      where: { id: transactionId },
      include: { items: { include: { product: true } } }
    });

    if (!transaction) {
      return { success: false, message: 'Transaksi tidak ditemukan.' };
    }

    // Authorization checks
    if (session.role === Role.CUSTOMER) {
      // Customers can only cancel a Pending transaction
      if (status !== 'Dibatalkan' || transaction.userId !== session.id || transaction.paymentStatus !== 'Pending') {
        return { success: false, message: 'Forbidden: Pembeli hanya bisa membatalkan transaksi yang berstatus Pending.' };
      }
    }

    if (session.role === Role.SELLER) {
      // Sellers can process their own product items in transactions (status transitions like Diproses, Dikirim)
      const sellerProfile = await prisma.sellerProfile.findUnique({
        where: { userId: session.id }
      });
      const hasSellerProduct = transaction.items.some(item => item.product.sellerId === sellerProfile?.id);
      if (!hasSellerProduct) {
        return { success: false, message: 'Forbidden: Transaksi tidak berisi produk Anda.' };
      }
    }

    // Perform database status update
    await prisma.transaction.update({
      where: { id: transactionId },
      data: { paymentStatus: status }
    });

    // Create notifications based on status
    let notifTitle = '';
    let notifDesc = '';
    let iconColor = '#3b82f6';
    let iconSvg = '';

    if (status === 'Diproses') {
      notifTitle = 'Pesanan Sedang Diproses';
      notifDesc = `Pesanan ${transactionId} sedang dipersiapkan dan dikemas oleh penjual.`;
      iconColor = '#3b82f6';
      iconSvg = '<path d="M21.5 12H16c-.7 0-1.3-.3-1.7-.8l-2.6-3.4c-.4-.5-1-.8-1.7-.8H2.5"></path><path d="M2.5 12h5.5c.7 0 1.3.3 1.7.8l2.6 3.4c.4.5 1 .8 1.7.8h5.5"></path>';
    } else if (status === 'Dikirim') {
      notifTitle = 'Pesanan Dikirim';
      notifDesc = `Pesanan ${transactionId} telah diserahkan ke kurir pengiriman.`;
      iconColor = '#8b5cf6';
      iconSvg = '<rect x="1" y="3" width="15" height="13"></rect><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon><circle cx="5.5" cy="18.5" r="2.5"></circle><circle cx="18.5" cy="18.5" r="2.5"></circle>';
    } else if (status === 'Selesai') {
      notifTitle = 'Pesanan Selesai';
      notifDesc = `Pesanan ${transactionId} telah diselesaikan dan diterima pembeli. Terima kasih telah berbelanja!`;
      iconColor = '#10b981';
      iconSvg = '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline>';
    } else if (status === 'Dibatalkan') {
      notifTitle = 'Pesanan Dibatalkan';
      notifDesc = `Pesanan ${transactionId} telah dibatalkan.`;
      iconColor = '#ef4444';
      iconSvg = '<circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line>';
      
      // RESTORE STOCKS if transaction is cancelled
      await prisma.$transaction(async (tx) => {
        for (const item of transaction.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } }
          });
        }
      });
    }

    if (notifTitle) {
      await prisma.notification.create({
        data: {
          userId: transaction.userId,
          title: notifTitle,
          desc: notifDesc,
          category: 'transaksi',
          iconColor,
          iconSvg
        }
      });
    }

    revalidatePath(`/riwayat-transaksi`);
    revalidatePath(`/dashboard-pembeli`);
    revalidatePath(`/dashboard-penjual`);
    revalidatePath(`/dashboard-admin`);
    return { success: true, message: `Status pesanan diperbarui menjadi: ${status}` };
  } catch (error: any) {
    console.error('Update transaction status error:', error);
    return { success: false, message: `Gagal memperbarui status: ${error.message || error}` };
  }
}
