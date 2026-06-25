import React from 'react';
import { getCart } from '@/app/actions/cart';
import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import CartPageClient from '@/components/CartPageClient';
import { Role } from '@prisma/client';

export default async function CartPage() {
  const session = await getSession();
  
  if (!session || session.role !== Role.CUSTOMER) {
    redirect('/login');
  }

  const res = await getCart();
  const cart = res.success ? res.cart : null;

  return (
    <div className="w-full">
      <CartPageClient initialCart={cart} />
    </div>
  );
}
