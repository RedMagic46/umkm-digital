import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Clean old data
  await prisma.aiKnowledge.deleteMany({});
  await prisma.review.deleteMany({});
  await prisma.notification.deleteMany({});
  await prisma.paymentProof.deleteMany({});
  await prisma.payment.deleteMany({});
  await prisma.transactionItem.deleteMany({});
  await prisma.transaction.deleteMany({});
  await prisma.cartItem.deleteMany({});
  await prisma.cart.deleteMany({});
  await prisma.productImage.deleteMany({});
  await prisma.product.deleteMany({});
  await prisma.category.deleteMany({});
  await prisma.sellerProfile.deleteMany({});
  await prisma.customerProfile.deleteMany({});
  await prisma.user.deleteMany({});

  // Hashes for passwords
  const salt = bcrypt.genSaltSync(10);
  const hashedPasswordAdmin = bcrypt.hashSync('admin', salt);
  const hashedPasswordUser = bcrypt.hashSync('user', salt);

  // 1. Seed Categories
  const categories = [
    { name: 'Kerajinan' },
    { name: 'Makanan' },
    { name: 'Minuman' },
    { name: 'Pakaian' },
    { name: 'Lain-lain' }
  ];

  const dbCategories = [];
  for (const cat of categories) {
    const created = await prisma.category.create({
      data: cat
    });
    dbCategories.push(created);
  }
  console.log(`Seeded ${dbCategories.length} categories.`);

  // 2. Seed Users & Profiles
  // Admin
  await prisma.user.create({
    data: {
      username: 'admin',
      email: 'admin@umkmdigital.id',
      password: hashedPasswordAdmin,
      role: Role.ADMIN,
      status: 'aktif'
    }
  });

  // Seller
  const sellerUser = await prisma.user.create({
    data: {
      username: 'seller',
      email: 'seller@umkmdigital.id',
      password: hashedPasswordUser,
      role: Role.SELLER,
      status: 'aktif',
      sellerProfile: {
        create: {
          shopName: 'Toko Kerajinan & Kopi Nusantara',
          shopDescription: 'Menyediakan produk-produk lokal terbaik seperti tas pandan, kopi Gayo, dan vas Bali.',
          shopAddress: 'Jl. Raya Nusantara No. 45, Tasikmalaya'
        }
      }
    },
    include: {
      sellerProfile: true
    }
  });

  const sellerProfile = sellerUser.sellerProfile!;

  // Pembeli / Customers
  await prisma.user.create({
    data: {
      username: 'pembeli',
      email: 'pembeli@gmail.com',
      password: hashedPasswordUser,
      role: Role.CUSTOMER,
      status: 'aktif',
      customerProfile: {
        create: {
          fullName: 'Pembeli Setia UMKM',
          phone: '081234567890',
          birthdate: new Date('1998-05-15'),
          address: 'Jl. Pemuda No. 10, Jakarta',
          postalCode: '10110',
          receiverPhone: '081234567890'
        }
      }
    }
  });

  await prisma.user.create({
    data: {
      username: 'budi_santoso',
      email: 'budi.santoso@gmail.com',
      password: hashedPasswordUser,
      role: Role.CUSTOMER,
      status: 'aktif',
      customerProfile: {
        create: {
          fullName: 'Budi Santoso',
          phone: '085678901234',
          birthdate: new Date('1990-08-20'),
          address: 'Jl. Merdeka No. 12, Bandung',
          postalCode: '40115',
          receiverPhone: '085678901234'
        }
      }
    }
  });

  await prisma.user.create({
    data: {
      username: 'siti_aminah',
      email: 'siti@yahoo.com',
      password: hashedPasswordUser,
      role: Role.CUSTOMER,
      status: 'aktif',
      customerProfile: {
        create: {
          fullName: 'Siti Aminah',
          phone: '081398765432',
          birthdate: new Date('1995-11-12'),
          address: 'Jl. Kartini No. 8, Solo',
          postalCode: '57135',
          receiverPhone: '081398765432'
        }
      }
    }
  });

  console.log('Seeded users and profiles.');

  // 3. Seed Products
  const catKerajinan = dbCategories.find(c => c.name === 'Kerajinan')!;
  const catMinuman = dbCategories.find(c => c.name === 'Minuman')!;
  const catPakaian = dbCategories.find(c => c.name === 'Pakaian')!;

  // Extract legacy base64 images from sql script if available
  const legacyImages: Record<string, string> = {
    prod_1: '/image/prod_1.jpg',
    prod_2: '/image/prod_2.jpg',
    prod_3: '/image/prod_3.jpg',
    prod_4: '/image/prod_4.jpg'
  };

  try {
    const sqlPath = path.join(__dirname, '../../UMKM-Digital/supabase_schema.sql');
    if (fs.existsSync(sqlPath)) {
      const sqlContent = fs.readFileSync(sqlPath, 'utf8');
      const regex = /\('prod_[1-4]',[\s\S]*?\)/g;
      const matches = sqlContent.match(regex);
      if (matches) {
        matches.slice(0, 4).forEach((m) => {
          const lastQuote = m.lastIndexOf("'");
          const secondLastQuote = m.lastIndexOf("'", lastQuote - 1);
          const imgData = m.substring(secondLastQuote + 1, lastQuote);
          
          const keyMatch = m.match(/'(prod_[1-4])'/);
          if (keyMatch && keyMatch[1]) {
            legacyImages[keyMatch[1]] = imgData;
          }
        });
      }
    }
  } catch (err) {
    console.warn('Failed to load legacy base64 images, using fallbacks:', err);
  }

  const products = [
    {
      id: 'prod_1',
      name: 'Tas Anyaman Pandan Khas Tasikmalaya',
      description: 'Tas anyaman tangan dari daun pandan pilihan khas Tasikmalaya. Ringan, ramah lingkungan, dan modis untuk kegiatan sehari-hari.',
      price: 250000.00,
      stock: 15,
      status: 'aktif',
      rating: 4.8,
      ulasanCount: 12,
      categoryId: catKerajinan.id,
      sellerId: sellerProfile.id,
      imageUrl: legacyImages.prod_1
    },
    {
      id: 'prod_2',
      name: 'Kopi Arabika Gayo Aceh Single Origin',
      description: 'Kopi Arabika premium asli dari dataran tinggi Gayo, Aceh. Diproses dengan teliti untuk menghasilkan aroma dan rasa yang khas serta asam yang seimbang.',
      price: 95000.00,
      stock: 40,
      status: 'aktif',
      rating: 4.9,
      ulasanCount: 24,
      categoryId: catMinuman.id,
      sellerId: sellerProfile.id,
      imageUrl: legacyImages.prod_2
    },
    {
      id: 'prod_3',
      name: 'Kemeja Batik Tulis Solo Sogan Premium',
      description: 'Kemeja batik pria eksklusif menggunakan teknik batik tulis tradisional khas Solo dengan motif sogan klasik. Bahan katun primissima berkualitas tinggi.',
      price: 450000.00,
      stock: 8,
      status: 'aktif',
      rating: 4.7,
      ulasanCount: 5,
      categoryId: catPakaian.id,
      sellerId: sellerProfile.id,
      imageUrl: legacyImages.prod_3
    },
    {
      id: 'prod_4',
      name: 'Vas Bunga Keramik Hias Patra Bali',
      description: 'Vas bunga keramik buatan tangan seniman lokal Bali dengan ukiran motif patra khas Bali. Sangat cocok sebagai dekorasi interior meja tamu Anda.',
      price: 350000.00,
      stock: 5,
      status: 'aktif',
      rating: 4.6,
      ulasanCount: 3,
      categoryId: catKerajinan.id,
      sellerId: sellerProfile.id,
      imageUrl: legacyImages.prod_4
    }
  ];

  for (const prod of products) {
    const { imageUrl, ...prodData } = prod;
    await prisma.product.create({
      data: {
        ...prodData,
        images: {
          create: [
            { url: imageUrl }
          ]
        }
      }
    });
  }
  console.log('Seeded products.');

  // 4. Seed AI Knowledge
  const aiKnowledgeBase = [
    {
      key: 'welcome',
      value: 'Halo! Selamat datang di Asisten AI UMKM Digital. Saya siap membantu menjawab pertanyaan Anda terkait metode pembayaran, status pengiriman, pengembalian barang, atau memberikan rekomendasi produk lokal terbaik kami.'
    },
    {
      key: 'shipping',
      value: 'Kami mendukung berbagai pilihan pengiriman terpercaya termasuk JNE, J&T, dan SiCepat. Ongkos kirim dihitung otomatis saat checkout berdasarkan alamat pengiriman Anda.'
    },
    {
      key: 'payments',
      value: 'Metode pembayaran utama yang kami sediakan adalah QRIS. Anda dapat memindai kode QRIS yang tampil setelah checkout dan mengunggah bukti pembayaran agar dapat diverifikasi oleh admin.'
    },
    {
      key: 'promo',
      value: 'Saat ini terdapat potongan harga promo untuk produk kerajinan vas bunga dan gratis ongkir minimal belanja Rp 200.000 menggunakan metode QRIS.'
    },
    {
      key: 'returns',
      value: 'Kebijakan Pengembalian Barang: Jika produk yang diterima rusak atau tidak sesuai, Anda dapat mengajukan komplain dalam waktu 2x24 jam sejak barang diterima dengan melampirkan video unboxing lengkap.'
    }
  ];

  for (const entry of aiKnowledgeBase) {
    await prisma.aiKnowledge.create({
      data: entry
    });
  }
  console.log('Seeded AI Knowledge Base.');

  console.log('Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
