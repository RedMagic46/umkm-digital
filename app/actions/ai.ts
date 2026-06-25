'use server';

import prisma from '@/lib/prisma';

export async function askAiAction(message: string) {
  const msg = message.trim().toLowerCase();
  if (!msg) {
    return { success: false, response: 'Pesan tidak boleh kosong.' };
  }

  let dbKey = '';
  if (['kirim', 'ongkir', 'sicepat', 'jne', 'j&t', 'kurir', 'pengiriman'].some(k => msg.includes(k))) {
    dbKey = 'shipping';
  } else if (['bayar', 'qris', 'transfer', 'rekening', 'pembayaran', 'cara bayar'].some(k => msg.includes(k))) {
    dbKey = 'payments';
  } else if (['promo', 'diskon', 'voucher', 'potongan', 'murah'].some(k => msg.includes(k))) {
    dbKey = 'promo';
  } else if (['retur', 'kembali', 'komplain', 'rusak', 'refund', 'garansi'].some(k => msg.includes(k))) {
    dbKey = 'returns';
  } else if (['halo', 'hi', 'pagi', 'siang', 'sore', 'malam', 'assalamualaikum', 'hello'].some(k => msg.includes(k))) {
    dbKey = 'welcome';
  }

  try {
    // 1. If keyword-matched FAQ key found, retrieve it from database
    if (dbKey) {
      const faq = await prisma.aiKnowledge.findUnique({
        where: { key: dbKey }
      });
      if (faq) {
        return { success: true, response: faq.value };
      }
    }

    // 2. Real-time product recommendations mapping
    if (msg.includes('kopi') || msg.includes('gayo') || msg.includes('minum')) {
      const product = await prisma.product.findUnique({
        where: { id: 'prod_2' }
      });
      if (product) {
        return {
          success: true,
          response: `Kami sangat merekomendasikan **${product.name}**. Kopi Arabika asli premium seharga Rp ${product.price.toLocaleString('id-ID')} dengan stok tersedia ${product.stock} pcs.`
        };
      }
    }

    if (msg.includes('tas') || msg.includes('anyaman') || msg.includes('pandan')) {
      const product = await prisma.product.findUnique({
        where: { id: 'prod_1' }
      });
      if (product) {
        return {
          success: true,
          response: `Rekomendasi tas lokal kami: **${product.name}** seharga Rp ${product.price.toLocaleString('id-ID')}. Ringan, ramah lingkungan, dan modis! Stok: ${product.stock} pcs.`
        };
      }
    }

    if (msg.includes('batik') || msg.includes('solo') || msg.includes('kemeja') || msg.includes('pakaian')) {
      const product = await prisma.product.findUnique({
        where: { id: 'prod_3' }
      });
      if (product) {
        return {
          success: true,
          response: `Dapatkan produk pakaian premium kami: **${product.name}** seharga Rp ${product.price.toLocaleString('id-ID')}. Motif sogan klasik yang elegan. Stok: ${product.stock} pcs.`
        };
      }
    }

    if (msg.includes('vas') || msg.includes('keramik') || msg.includes('bunga') || msg.includes('hias')) {
      const product = await prisma.product.findUnique({
        where: { id: 'prod_4' }
      });
      if (product) {
        return {
          success: true,
          response: `Untuk hiasan rumah, coba **${product.name}** buatan seniman Bali seharga Rp ${product.price.toLocaleString('id-ID')}. Stok terbatas sisa ${product.stock} pcs.`
        };
      }
    }

    // 3. Fallback to general welcome and query tips
    const welcome = await prisma.aiKnowledge.findUnique({
      where: { key: 'welcome' }
    });

    const defaultWelcome = welcome?.value || 'Halo! Saya asisten AI UMKM Digital.';
    const fallback = `${defaultWelcome} Anda bisa bertanya mengenai produk (kopi, tas, batik, vas), rekomendasi belanja, voucher diskon (promo), info kurir pengiriman (ongkir), atau tata cara pembayaran (QRIS).`;
    return { success: true, response: fallback };
  } catch (error: any) {
    console.error('AI query error:', error);
    return { success: false, response: 'Maaf, sistem AI sedang mengalami gangguan koneksi database. Silakan coba sesaat lagi.' };
  }
}
