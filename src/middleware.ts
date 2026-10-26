import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

const getSecretKey = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('FATAL: JWT_SECRET environment variable is missing.');
  return new TextEncoder().encode(secret);
};

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;

  // Protect /admin, /cashier, and /scan routes
  const isProtected = path.startsWith('/admin') || path.startsWith('/cashier') || path.startsWith('/scan');

  if (isProtected) {
    const sessionCookie = request.cookies.get('session');

    if (!sessionCookie) {
      const redirectUrl = path.startsWith('/scan') 
        ? `/login?redirect=${encodeURIComponent(request.nextUrl.pathname + request.nextUrl.search)}`
        : '/login';
      return NextResponse.redirect(new URL(redirectUrl, request.url));
    }

    try {
      const { payload } = await jwtVerify(sessionCookie.value, getSecretKey());
      
      // RBAC: Cashiers cannot access Admin dashboard
      if (path.startsWith('/admin') && payload.role !== 'ADMIN' && payload.role !== 'OWNER') {
        return NextResponse.redirect(new URL('/cashier', request.url));
      }

    } catch {
      // Invalid or expired token
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }

  // If already logged in and visiting /login, redirect to their portal
  if (path === '/login') {
    const sessionCookie = request.cookies.get('session');
    if (sessionCookie) {
      try {
        const { payload } = await jwtVerify(sessionCookie.value, getSecretKey());
        if (payload.role === 'ADMIN') {
          return NextResponse.redirect(new URL('/admin', request.url));
        } else {
          return NextResponse.redirect(new URL('/cashier', request.url));
        }
      } catch {}
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/cashier/:path*', '/scan/:path*', '/login'],
};
