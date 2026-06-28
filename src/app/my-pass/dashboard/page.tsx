import { redirect } from 'next/navigation';
import { getCustomerSession, destroyCustomerSession } from '@/lib/customerAuth';
import { prisma } from '@/lib/prisma';
import Link from 'next/link';

export default async function CustomerDashboard() {
  const session = await getCustomerSession();
  
  if (!session || !session.email) {
    redirect('/my-pass');
  }

  const passes = await prisma.pass.findMany({
    where: { email: session.email },
    include: { cinema: true },
    orderBy: { createdAt: 'desc' }
  });

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0a0a0a', color: 'white', padding: '2rem 1rem' }}>
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3rem', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '1.8rem', color: '#fbbf24', margin: 0 }}>My Passes</h1>
            <p style={{ color: '#9ca3af', margin: '0.25rem 0 0 0' }}>{session.email}</p>
          </div>
          <form action={async () => {
            'use server';
            await destroyCustomerSession();
            redirect('/my-pass');
          }}>
            <button type="submit" style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: 'white', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer' }}>
              Logout
            </button>
          </form>
        </header>

        {passes.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', background: 'rgba(255,255,255,0.05)', borderRadius: '12px' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🎟️</div>
            <h2 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>No Passes Found</h2>
            <p style={{ color: '#9ca3af', marginBottom: '1.5rem' }}>You don&apos;t have any active cinema passes associated with this email.</p>
            <Link href="/" className="btn btn-gold">Buy a Pass</Link>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '1.5rem' }}>
            {passes.map(pass => {
              const isExpired = pass.expiresAt && new Date(pass.expiresAt) < new Date();
              const isExhausted = pass.usesLeft <= 0;
              const isInvalid = isExpired || isExhausted;
              
              return (
                <div key={pass.id} style={{ 
                  background: 'rgba(255,255,255,0.05)', 
                  border: `1px solid ${isInvalid ? 'rgba(239,68,68,0.3)' : 'rgba(34,197,94,0.3)'}`,
                  borderRadius: '16px', 
                  padding: '1.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1rem'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <h3 style={{ margin: '0 0 0.25rem 0', fontSize: '1.3rem', color: isInvalid ? '#ef4444' : '#fbbf24' }}>
                        {pass.cinema?.name || 'Fusion Cinemas'} Pass
                      </h3>
                      <p style={{ margin: 0, color: '#9ca3af', fontSize: '0.9rem' }}>For {pass.name}</p>
                    </div>
                    
                    <div style={{ padding: '0.25rem 0.75rem', borderRadius: '999px', fontSize: '0.8rem', fontWeight: 'bold', background: isInvalid ? 'rgba(239,68,68,0.1)' : 'rgba(34,197,94,0.1)', color: isInvalid ? '#ef4444' : '#22c55e' }}>
                      {isExpired ? 'EXPIRED' : isExhausted ? 'USED UP' : 'ACTIVE'}
                    </div>
                  </div>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', background: 'rgba(0,0,0,0.3)', padding: '1rem', borderRadius: '8px' }}>
                    <div>
                      <div style={{ fontSize: '0.8rem', color: '#9ca3af' }}>Uses Left</div>
                      <div style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>{pass.usesLeft} / {pass.totalLimit}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.8rem', color: '#9ca3af' }}>Valid Until</div>
                      <div style={{ fontSize: '1.1rem' }}>{pass.expiresAt ? new Date(pass.expiresAt).toLocaleDateString() : 'N/A'}</div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
                    <Link href={`/p/${pass.id}`} className="btn btn-gold" style={{ flex: 1, textAlign: 'center', background: '#fbbf24', color: 'black' }}>
                      Show QR Code
                    </Link>
                    {isInvalid && (
                      <Link href={`/?cinemaId=${pass.cinemaId}`} className="btn btn-secondary" style={{ flex: 1, textAlign: 'center' }}>
                        Renew Pass
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
