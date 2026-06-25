'use server';

import prisma from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { Role } from '@prisma/client';
import { revalidatePath } from 'next/cache';

export async function getCart() {
  const session = await getSession();
  if (!session || session.role !== Role.CUSTOMER) {
    return { success: false, message: 'Unauthorized', items: [] };
  }

  try {
    // Get or create cart
    let cart = await prisma.cart.findUnique({
      where: { userId: session.id },
      include: {
        items: {
          include: {
            product: {
              include: {
                images: true
              }
            }
          }
        }
      }
    });

    if (!cart) {
      cart = await prisma.cart.create({
        data: { userId: session.id },
        include: {
          items: {
            include: {
              product: {
                include: {
                  images: true
                }
              }
            }
          }
        }
      });
    }

    return { success: true, cart };
  } catch (error: any) {
    console.error('Get cart error:', error);
    return { success: false, message: error.message || 'Gagal memuat keranjang.', cart: null };
  }
}

export async function addToCartAction(productId: string, quantity: number = 1) {
  const session = await getSession();
  if (!session || session.role !== Role.CUSTOMER) {
    return { success: false, message: 'Hanya pembeli yang dapat berbelanja.' };
  }

  try {
    // Get or create cart
    let cart = await prisma.cart.findUnique({
      where: { userId: session.id }
    });

    if (!cart) {
      cart = await prisma.cart.create({
        data: { userId: session.id }
      });
    }

    // Check product stock
    const product = await prisma.product.findUnique({
      where: { id: productId }
    });

    if (!product || product.status !== 'aktif') {
      return { success: false, message: 'Produk tidak ditemukan atau tidak aktif.' };
    }

    // Check if item already in cart
    const existingItem = await prisma.cartItem.findFirst({
      where: {
        cartId: cart.id,
        productId
      }
    });

    const targetQuantity = existingItem ? existingItem.quantity + quantity : quantity;

    if (product.stock < targetQuantity) {
      return { success: false, message: `Stok tidak cukup. Stok tersedia: ${product.stock}` };
    }

    if (existingItem) {
      await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: targetQuantity }
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId,
          quantity
        }
      });
    }

    revalidatePath('/keranjang');
    return { success: true, message: 'Produk ditambahkan ke keranjang belanja.' };
  } catch (error: any) {
    console.error('Add to cart error:', error);
    return { success: false, message: `Gagal menambahkan ke keranjang: ${error.message || error}` };
  }
}

export async function updateCartItemQuantity(itemId: string, quantity: number) {
  const session = await getSession();
  if (!session || session.role !== Role.CUSTOMER) {
    return { success: false, message: 'Unauthorized' };
  }

  if (quantity <= 0) {
    return await deleteCartItemAction(itemId);
  }

  try {
    const item = await prisma.cartItem.findUnique({
      where: { id: itemId },
      include: {
        product: true,
        cart: true
      }
    });

    if (!item || item.cart.userId !== session.id) {
      return { success: false, message: 'Item tidak ditemukan.' };
    }

    if (item.product.stock < quantity) {
      return { success: false, message: `Stok tidak mencukupi. Tersedia: ${item.product.stock}` };
    }

    await prisma.cartItem.update({
      where: { id: itemId },
      data: { quantity }
    });

    revalidatePath('/keranjang');
    return { success: true, message: 'Jumlah barang diperbarui.' };
  } catch (error: any) {
    console.error('Update cart item error:', error);
    return { success: false, message: error.message || 'Gagal memperbarui jumlah.' };
  }
}

export async function deleteCartItemAction(itemId: string) {
  const session = await getSession();
  if (!session || session.role !== Role.CUSTOMER) {
    return { success: false, message: 'Unauthorized' };
  }

  try {
    const item = await prisma.cartItem.findUnique({
      where: { id: itemId },
      include: { cart: true }
    });

    if (!item || item.cart.userId !== session.id) {
      return { success: false, message: 'Item tidak ditemukan.' };
    }

    await prisma.cartItem.delete({
      where: { id: itemId }
    });

    revalidatePath('/keranjang');
    return { success: true, message: 'Barang dihapus dari keranjang.' };
  } catch (error: any) {
    console.error('Delete cart item error:', error);
    return { success: false, message: error.message || 'Gagal menghapus barang.' };
  }
}

export async function clearCartAction() {
  const session = await getSession();
  if (!session) return { success: false, message: 'Unauthorized' };

  try {
    const cart = await prisma.cart.findUnique({
      where: { userId: session.id }
    });

    if (cart) {
      await prisma.cartItem.deleteMany({
        where: { cartId: cart.id }
      });
    }

    revalidatePath('/keranjang');
    return { success: true };
  } catch (error: any) {
    console.error('Clear cart error:', error);
    return { success: false, message: error.message || 'Gagal mengosongkan keranjang.' };
  }
}
