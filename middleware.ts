import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifySessionToken } from './lib/auth';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Extract token from cookies
  const token = request.cookies.get('session')?.value;
  
  // Verify token
  const session = token ? await verifySessionToken(token) : null;

  // Protect admin dashboard
  if (pathname.startsWith('/dashboard-admin')) {
    if (!session) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    if (session.role !== 'ADMIN') {
      // Redirect to correct dashboard based on role
      if (session.role === 'SELLER') {
        return NextResponse.redirect(new URL('/dashboard-penjual', request.url));
      }
      return NextResponse.redirect(new URL('/dashboard-pembeli', request.url));
    }
  }

  // Protect seller dashboard
  if (pathname.startsWith('/dashboard-penjual')) {
    if (!session) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    if (session.role !== 'SELLER') {
      if (session.role === 'ADMIN') {
        return NextResponse.redirect(new URL('/dashboard-admin', request.url));
      }
      return NextResponse.redirect(new URL('/dashboard-pembeli', request.url));
    }
  }

  // Protect customer routes
  if (
    pathname.startsWith('/dashboard-pembeli') ||
    pathname.startsWith('/keranjang') ||
    pathname.startsWith('/checkout') ||
    pathname.startsWith('/riwayat-transaksi') ||
    pathname.startsWith('/notifikasi') ||
    pathname.startsWith('/upload-bukti') ||
    pathname.startsWith('/pembayaran-qris')
  ) {
    if (!session) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    // Admin and Seller shouldn't place orders via pembeli dashboard
    if (session.role !== 'CUSTOMER') {
      if (session.role === 'ADMIN') {
        return NextResponse.redirect(new URL('/dashboard-admin', request.url));
      }
      return NextResponse.redirect(new URL('/dashboard-penjual', request.url));
    }
  }

  // Redirect logged-in users away from auth pages
  if (pathname === '/login' || pathname === '/register') {
    if (session) {
      if (session.role === 'ADMIN') {
        return NextResponse.redirect(new URL('/dashboard-admin', request.url));
      }
      if (session.role === 'SELLER') {
        return NextResponse.redirect(new URL('/dashboard-penjual', request.url));
      }
      return NextResponse.redirect(new URL('/dashboard-pembeli', request.url));
    }
  }

  return NextResponse.next();
}

// Config to specify matching paths
export const config = {
  matcher: [
    '/dashboard-admin/:path*',
    '/dashboard-penjual/:path*',
    '/dashboard-pembeli/:path*',
    '/keranjang/:path*',
    '/checkout/:path*',
    '/riwayat-transaksi/:path*',
    '/notifikasi/:path*',
    '/upload-bukti/:path*',
    '/pembayaran-qris/:path*',
    '/login',
    '/register',
  ],
};
