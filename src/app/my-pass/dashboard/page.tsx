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
    <div className="dashboard-style-1">
      <div className="dashboard-style-2">
        
        <header className="dashboard-style-3">
          <div>
            <h1 className="dashboard-style-4">My Passes</h1>
            <p className="dashboard-style-5">{session.email}</p>
          </div>
          <form action={async () => {
            'use server';
            await destroyCustomerSession();
            redirect('/my-pass');
          }}>
            <button type="submit" className="dashboard-style-6">
              Logout
            </button>
          </form>
        </header>

        {passes.length === 0 ? (
          <div className="dashboard-style-7">
            <div className="dashboard-style-8">🎟️</div>
            <h2 className="dashboard-style-9">No Passes Found</h2>
            <p className="dashboard-style-10">You don&apos;t have any active cinema passes associated with this email.</p>
            <Link href="/" className="btn btn-gold">Buy a Pass</Link>
          </div>
        ) : (
          <div className="dashboard-style-11">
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
                  <div className="dashboard-style-12">
                    <div>
                      <h3 style={{ margin: '0 0 0.25rem 0', fontSize: '1.3rem', color: isInvalid ? '#ef4444' : '#fbbf24' }}>
                        {pass.cinema?.name || 'Fusion Cinemas'} Pass
                      </h3>
                      <p className="dashboard-style-13">For {pass.name}</p>
                    </div>
                    
                    <div style={{ padding: '0.25rem 0.75rem', borderRadius: '999px', fontSize: '0.8rem', fontWeight: 'bold', background: isInvalid ? 'rgba(239,68,68,0.1)' : 'rgba(34,197,94,0.1)', color: isInvalid ? '#ef4444' : '#22c55e' }}>
                      {isExpired ? 'EXPIRED' : isExhausted ? 'USED UP' : 'ACTIVE'}
                    </div>
                  </div>
                  
                  <div className="dashboard-style-14">
                    <div>
                      <div className="dashboard-style-15">Uses Left</div>
                      <div className="dashboard-style-16">{pass.usesLeft} / {pass.totalLimit}</div>
                    </div>
                    <div>
                      <div className="dashboard-style-17">Valid Until</div>
                      <div className="dashboard-style-18">{pass.expiresAt ? new Date(pass.expiresAt).toLocaleDateString() : 'N/A'}</div>
                    </div>
                  </div>

                  <div className="dashboard-style-19">
                    <Link href={`/p/${pass.id}`} className="btn btn-gold dashboard-style-20">
                      Show QR Code
                    </Link>
                    {isInvalid && (
                      <Link href={`/?cinemaId=${pass.cinemaId}`} className="btn btn-secondary dashboard-style-21">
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
