'use server';

import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { setSession, removeSession, getSession } from '@/lib/auth';
import { Role } from '@prisma/client';

export async function loginAction(prevState: any, formData: FormData) {
  const usernameOrEmail = formData.get('username')?.toString().trim();
  const password = formData.get('password')?.toString();

  if (!usernameOrEmail || !password) {
    return { success: false, message: 'Username/Email dan Password wajib diisi.' };
  }

  try {
    // Find user
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { username: usernameOrEmail },
          { email: usernameOrEmail }
        ]
      }
    });

    if (!user) {
      return { success: false, message: 'Username atau Email tidak terdaftar.' };
    }

    if (user.status !== 'aktif') {
      return { success: false, message: 'Akun Anda dinonaktifkan. Hubungi admin.' };
    }

    // Verify password
    const isPasswordValid = bcrypt.compareSync(password, user.password);
    if (!isPasswordValid) {
      return { success: false, message: 'Kata sandi salah.' };
    }

    // Set session
    await setSession({
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role
    });

    return {
      success: true,
      role: user.role,
      message: 'Login berhasil!'
    };
  } catch (error: any) {
    console.error('Login error:', error);
    return { success: false, message: `Koneksi database gagal: ${error.message || error}` };
  }
}

export async function registerAction(prevState: any, formData: FormData) {
  const username = formData.get('username')?.toString().trim();
  const email = formData.get('email')?.toString().trim();
  const password = formData.get('password')?.toString();
  const roleInput = formData.get('role')?.toString() || 'CUSTOMER';

  if (!username || !email || !password) {
    return { success: false, message: 'Semua field wajib diisi.' };
  }

  if (username.toLowerCase() === 'admin') {
    return { success: false, message: 'Username "admin" tidak tersedia.' };
  }

  const role = roleInput === 'SELLER' ? Role.SELLER : Role.CUSTOMER;

  try {
    // Check if exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { username },
          { email }
        ]
      }
    });

    if (existingUser) {
      return { success: false, message: 'Username atau Email sudah terdaftar.' };
    }

    // Hash password
    const salt = bcrypt.genSaltSync(10);
    const hashedPassword = bcrypt.hashSync(password, salt);

    // Create user and profile
    const newUser = await prisma.user.create({
      data: {
        username,
        email,
        password: hashedPassword,
        role,
        status: 'aktif',
        sellerProfile: role === Role.SELLER ? {
          create: {
            shopName: `Toko ${username}`,
            shopDescription: 'Selamat datang di toko kami!',
            shopAddress: ''
          }
        } : undefined,
        customerProfile: role === Role.CUSTOMER ? {
          create: {
            fullName: username,
            phone: '',
            address: ''
          }
        } : undefined
      }
    });

    // Create welcome notification
    await prisma.notification.create({
      data: {
        userId: newUser.id,
        title: 'Selamat Datang di UMKM Digital',
        desc: 'Terima kasih telah bergabung! Jelajahi produk lokal terbaik dari seluruh Indonesia.',
        category: 'sistem',
        iconColor: '#3b82f6',
        iconSvg: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><circle cx="12" cy="11" r="1"></circle><line x1="12" y1="11" x2="12" y2="14"></line>'
      }
    });

    // Auto login
    await setSession({
      id: newUser.id,
      username: newUser.username,
      email: newUser.email,
      role: newUser.role
    });

    return {
      success: true,
      role: newUser.role,
      message: 'Pendaftaran berhasil!'
    };
  } catch (error: any) {
    console.error('Registration error:', error);
    return { success: false, message: `Pendaftaran gagal: ${error.message || error}` };
  }
}

export async function logoutAction() {
  await removeSession();
  return { success: true };
}

export async function updateProfileAction(formData: FormData) {
  const session = await getSession();
  if (!session) return { success: false, message: 'Unauthorized' };

  const fullName = formData.get('fullName')?.toString();
  const phone = formData.get('phone')?.toString();
  const birthdateStr = formData.get('birthdate')?.toString();
  const address = formData.get('address')?.toString();
  const postalCode = formData.get('postalCode')?.toString();
  const receiverPhone = formData.get('receiverPhone')?.toString();
  const avatar = formData.get('avatar')?.toString();
  const password = formData.get('password')?.toString();

  // Seller specific fields
  const shopName = formData.get('shopName')?.toString();
  const shopDescription = formData.get('shopDescription')?.toString();
  const shopAddress = formData.get('shopAddress')?.toString();

  try {
    const dateNow = new Date();
    const timeStr = dateNow.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const dateStr = dateNow.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    const lastModified = `${dateStr} pukul ${timeStr}`;

    const updateData: any = {};
    
    if (password) {
      const salt = bcrypt.genSaltSync(10);
      updateData.password = bcrypt.hashSync(password, salt);
    }

    await prisma.$transaction(async (tx) => {
      // Update basic fields
      if (Object.keys(updateData).length > 0) {
        await tx.user.update({
          where: { id: session.id },
          data: updateData
        });
      }

      if (session.role === Role.CUSTOMER) {
        const customerProfileData: any = { lastModified };
        if (fullName !== undefined) customerProfileData.fullName = fullName;
        if (phone !== undefined) customerProfileData.phone = phone;
        if (address !== undefined) customerProfileData.address = address;
        if (postalCode !== undefined) customerProfileData.postalCode = postalCode;
        if (receiverPhone !== undefined) customerProfileData.receiverPhone = receiverPhone;
        if (avatar !== undefined) customerProfileData.avatar = avatar;
        if (birthdateStr) customerProfileData.birthdate = new Date(birthdateStr);

        await tx.customerProfile.update({
          where: { userId: session.id },
          data: customerProfileData
        });
      } else if (session.role === Role.SELLER) {
        const sellerProfileData: any = {};
        if (shopName !== undefined) sellerProfileData.shopName = shopName;
        if (shopDescription !== undefined) sellerProfileData.shopDescription = shopDescription;
        if (shopAddress !== undefined) sellerProfileData.shopAddress = shopAddress;

        if (Object.keys(sellerProfileData).length > 0) {
          await tx.sellerProfile.update({
            where: { userId: session.id },
            data: sellerProfileData
          });
        }
      }
    });

    return { success: true, message: 'Profil berhasil diperbarui.' };
  } catch (error: any) {
    console.error('Update profile error:', error);
    return { success: false, message: `Gagal memperbarui profil: ${error.message || error}` };
  }
}

export async function getUserProfile() {
  const session = await getSession();
  if (!session) return null;

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.id },
      include: {
        customerProfile: true,
        sellerProfile: true
      }
    });
    return user;
  } catch (error) {
    console.error('Get profile error:', error);
    return null;
  }
}
