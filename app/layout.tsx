import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import Navbar from '@/components/Navbar';
import AiChatbot from '@/components/AiChatbot';
import { ToastProvider } from '@/components/Toast';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { Role } from '@prisma/client';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
});

export const metadata: Metadata = {
  title: 'UMKM Digital - Portal UMKM & Produk Lokal Terlengkap',
  description: 'Temukan produk lokal pilihan khas Nusantara dari kerajinan, makanan, minuman, hingga pakaian premium.',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getSession();
  
  let cartCount = 0;
  if (user && user.role === Role.CUSTOMER) {
    try {
      const cart = await prisma.cart.findUnique({
        where: { userId: user.id },
        include: { _count: { select: { items: true } } }
      });
      cartCount = cart?._count?.items || 0;
    } catch (e) {
      console.error('Error loading cart count in layout:', e);
    }
  }

  return (
    <html lang="id" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200">
        <ToastProvider>
          <Navbar user={user} initialCartCount={cartCount} />
          
          <main className="flex-1 flex flex-col w-full mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
            {children}
          </main>
          
          <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-6 text-center text-xs text-slate-400">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <p>&copy; {new Date().getFullYear()} UMKM Digital. Rebuilt with Next.js 16 & TypeScript.</p>
            </div>
          </footer>

          <AiChatbot />
        </ToastProvider>
      </body>
    </html>
  );
}
