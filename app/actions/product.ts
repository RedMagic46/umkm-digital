'use server';

import prisma from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { Role } from '@prisma/client';
import { revalidatePath } from 'next/cache';

export async function getProducts(search?: string, categoryName?: string) {
  try {
    const where: any = { status: 'aktif' };
    
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } }
      ];
    }

    if (categoryName && categoryName !== 'Semua') {
      where.category = {
        name: categoryName
      };
    }

    const products = await prisma.product.findMany({
      where,
      include: {
        images: true,
        category: true,
        seller: true
      },
      orderBy: { createdAt: 'desc' }
    });

    return { success: true, products };
  } catch (error: any) {
    console.error('Get products error:', error);
    return { success: false, message: error.message || 'Gagal memuat produk.' };
  }
}

export async function getCategories() {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { name: 'asc' }
    });
    return { success: true, categories };
  } catch (error: any) {
    console.error('Get categories error:', error);
    return { success: false, message: error.message || 'Gagal memuat kategori.' };
  }
}

export async function getProductById(id: string) {
  try {
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        images: true,
        category: true,
        seller: true,
        reviews: {
          orderBy: { date: 'desc' }
        }
      }
    });

    if (!product) {
      return { success: false, message: 'Produk tidak ditemukan.' };
    }

    return { success: true, product };
  } catch (error: any) {
    console.error('Get product details error:', error);
    return { success: false, message: error.message || 'Gagal memuat detail produk.' };
  }
}

export async function createProductAction(formData: FormData) {
  const session = await getSession();
  if (!session || (session.role !== Role.SELLER && session.role !== Role.ADMIN)) {
    return { success: false, message: 'Unauthorized' };
  }

  const name = formData.get('name')?.toString();
  const description = formData.get('description')?.toString();
  const price = parseFloat(formData.get('price')?.toString() || '0');
  const stock = parseInt(formData.get('stock')?.toString() || '0');
  const categoryId = formData.get('categoryId')?.toString();
  const imageUrl = formData.get('imageUrl')?.toString();

  if (!name || !categoryId || price <= 0 || stock < 0) {
    return { success: false, message: 'Input tidak valid. Isi semua field dengan benar.' };
  }

  try {
    let sellerId = '';
    if (session.role === Role.SELLER) {
      const seller = await prisma.sellerProfile.findUnique({
        where: { userId: session.id }
      });
      if (!seller) return { success: false, message: 'Seller profile not found' };
      sellerId = seller.id;
    } else {
      // Admin creating on behalf of a seller or general. Take the first seller or standard admin shop
      const firstSeller = await prisma.sellerProfile.findFirst();
      if (!firstSeller) return { success: false, message: 'No seller profiles exist' };
      sellerId = firstSeller.id;
    }

    const newProduct = await prisma.product.create({
      data: {
        name,
        description,
        price,
        stock,
        categoryId,
        sellerId,
        images: imageUrl ? {
          create: [{ url: imageUrl }]
        } : undefined
      }
    });

    revalidatePath('/');
    return { success: true, product: newProduct, message: 'Produk berhasil ditambahkan.' };
  } catch (error: any) {
    console.error('Create product error:', error);
    return { success: false, message: `Gagal menambahkan produk: ${error.message || error}` };
  }
}

export async function updateProductAction(formData: FormData) {
  const session = await getSession();
  if (!session || (session.role !== Role.SELLER && session.role !== Role.ADMIN)) {
    return { success: false, message: 'Unauthorized' };
  }

  const id = formData.get('id')?.toString();
  const name = formData.get('name')?.toString();
  const description = formData.get('description')?.toString();
  const price = parseFloat(formData.get('price')?.toString() || '0');
  const stock = parseInt(formData.get('stock')?.toString() || '0');
  const categoryId = formData.get('categoryId')?.toString();
  const imageUrl = formData.get('imageUrl')?.toString();

  if (!id || !name || !categoryId || price <= 0 || stock < 0) {
    return { success: false, message: 'Input tidak valid.' };
  }

  try {
    const existing = await prisma.product.findUnique({
      where: { id },
      include: { seller: true }
    });

    if (!existing) {
      return { success: false, message: 'Produk tidak ditemukan.' };
    }

    // Authorization check
    if (session.role === Role.SELLER && existing.seller.userId !== session.id) {
      return { success: false, message: 'Forbidden: Anda tidak memiliki akses ke produk ini.' };
    }

    await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id },
        data: {
          name,
          description,
          price,
          stock,
          categoryId
        }
      });

      if (imageUrl) {
        // Delete old image references
        await tx.productImage.deleteMany({ where: { productId: id } });
        // Create new image reference
        await tx.productImage.create({
          data: {
            productId: id,
            url: imageUrl
          }
        });
      }
    });

    revalidatePath(`/detail-produk/${id}`);
    revalidatePath('/');
    return { success: true, message: 'Produk berhasil diperbarui.' };
  } catch (error: any) {
    console.error('Update product error:', error);
    return { success: false, message: `Gagal memperbarui produk: ${error.message || error}` };
  }
}

export async function deleteProductAction(id: string) {
  const session = await getSession();
  if (!session || (session.role !== Role.SELLER && session.role !== Role.ADMIN)) {
    return { success: false, message: 'Unauthorized' };
  }

  try {
    const existing = await prisma.product.findUnique({
      where: { id },
      include: { seller: true }
    });

    if (!existing) {
      return { success: false, message: 'Produk tidak ditemukan.' };
    }

    // Authorization check
    if (session.role === Role.SELLER && existing.seller.userId !== session.id) {
      return { success: false, message: 'Forbidden' };
    }

    await prisma.product.delete({
      where: { id }
    });

    revalidatePath('/');
    return { success: true, message: 'Produk berhasil dihapus.' };
  } catch (error: any) {
    console.error('Delete product error:', error);
    return { success: false, message: `Gagal menghapus produk: ${error.message || error}` };
  }
}

export async function addProductReviewAction(productId: string, rating: number, content: string) {
  const session = await getSession();
  if (!session || session.role !== Role.CUSTOMER) {
    return { success: false, message: 'Hanya pembeli yang dapat memberikan ulasan.' };
  }

  if (rating < 1 || rating > 5) {
    return { success: false, message: 'Rating harus antara 1 sampai 5.' };
  }

  try {
    await prisma.$transaction(async (tx) => {
      // Create review
      await tx.review.create({
        data: {
          productId,
          username: session.username,
          author: session.username,
          rating,
          content
        }
      });

      // Recalculate average rating & count
      const reviews = await tx.review.findMany({
        where: { productId }
      });

      const total = reviews.length;
      const sum = reviews.reduce((acc, curr) => acc + curr.rating, 0);
      const avg = Math.round((sum / total) * 10) / 10;

      await tx.product.update({
        where: { id: productId },
        data: {
          rating: avg,
          ulasanCount: total
        }
      });
    });

    revalidatePath(`/detail-produk/${productId}`);
    return { success: true, message: 'Ulasan berhasil ditambahkan.' };
  } catch (error: any) {
    console.error('Add review error:', error);
    return { success: false, message: `Gagal menambahkan ulasan: ${error.message || error}` };
  }
}

export async function getSellerProducts() {
  const session = await getSession();
  if (!session || session.role !== Role.SELLER) return { success: false, products: [] };
  try {
    const seller = await prisma.sellerProfile.findUnique({
      where: { userId: session.id }
    });
    if (!seller) return { success: false, products: [] };
    const products = await prisma.product.findMany({
      where: { sellerId: seller.id },
      include: { category: true, images: true },
      orderBy: { createdAt: 'desc' }
    });
    return { success: true, products };
  } catch (error: any) {
    console.error('Get seller products error:', error);
    return { success: false, products: [] };
  }
}
