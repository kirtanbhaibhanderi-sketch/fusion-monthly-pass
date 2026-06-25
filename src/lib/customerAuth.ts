import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

const SECRET_KEY = new TextEncoder().encode(
  process.env.JWT_SECRET || 'fusion-cinema-super-secret-key-12345'
);

// Create a short-lived token for the email link (valid for 15 mins)
export async function createMagicLinkToken(email: string) {
  return await new SignJWT({ email })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('15m')
    .sign(SECRET_KEY);
}

// Verify the magic link token
export async function verifyMagicLinkToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, SECRET_KEY);
    return payload as { email: string };
  } catch (err) {
    return null;
  }
}

// Create the actual customer session cookie
export async function createCustomerSession(email: string) {
  const jwt = await new SignJWT({ email, role: 'CUSTOMER' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(SECRET_KEY);

  const cookieStore = await cookies();
  cookieStore.set('customer_session', jwt, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30 // 30 days
  });
}

// Get customer session from cookie
export async function getCustomerSession() {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get('customer_session');

  if (!sessionCookie) return null;

  try {
    const { payload } = await jwtVerify(sessionCookie.value, SECRET_KEY);
    return payload as { email: string; role: string };
  } catch (err) {
    return null;
  }
}

// Destroy customer session
export async function destroyCustomerSession() {
  const cookieStore = await cookies();
  cookieStore.delete('customer_session');
}
