import React from 'react';
import { getCart } from '@/app/actions/cart';
import { getUserProfile } from '@/app/actions/auth';
import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import CheckoutPageClient from '@/components/CheckoutPageClient';
import { Role } from '@prisma/client';

export default async function CheckoutPage() {
  const session = await getSession();
  
  if (!session || session.role !== Role.CUSTOMER) {
    redirect('/login');
  }

  const cartRes = await getCart();
  const cart = cartRes.success ? cartRes.cart : null;

  if (!cart || !cart.items || cart.items.length === 0) {
    redirect('/keranjang');
  }

  const profile = await getUserProfile();

  return (
    <div className="w-full">
      <CheckoutPageClient initialCart={cart} customerProfile={profile?.customerProfile} />
    </div>
  );
}
