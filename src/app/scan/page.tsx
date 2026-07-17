import { prisma } from '@/lib/prisma';
import ScanAction from './ScanAction';
import ScanFeedback from './ScanFeedback';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function ScanPage({
  searchParams,
}: {
  searchParams: { id?: string };
}) {
  const session = await getSession();
  const { id } = await searchParams;

  if (!session) {
    return (
      <div className="container text-center mt-4rem">
        <h1 className="title text-danger">Unauthorized Access</h1>
        <p className="mb-2rem">You must be logged in as Staff to validate passes.</p>
        <a href={`/login?redirect=${encodeURIComponent(`/scan?id=${id || ''}`)}`} className="btn btn-secondary">Go to Login</a>
      </div>
    );
  }


  if (!id) {
    return (
      <div className="container text-center mt-4rem">
        <ScanFeedback isValid={false} message="Invalid QR Code" />
        <h1 className="title text-danger">Invalid QR Code</h1>
        <p>No Pass ID provided in the URL.</p>
      </div>
    );
  }

  const pass = await prisma.pass.findUnique({
    where: { id },
    include: { usageLogs: true }
  });

  if (!pass) {
    return (
      <div className="container text-center mt-4rem">
        <ScanFeedback isValid={false} message="Pass Not Found" />
        <h1 className="title text-danger">Pass Not Found</h1>
        <p>The scanned pass ID does not exist in the system.</p>
      </div>
    );
  }

  if (!pass.isPaid) {
    return (
      <div className="container text-center mt-4rem">
        <ScanFeedback isValid={false} message="Pass Not Paid" />
        <h1 className="title text-danger">Pass Not Paid</h1>
        <p>This pass has not been paid for yet.</p>
      </div>
    );
  }

  let computedExpiresAt = pass.expiresAt ? new Date(pass.expiresAt) : null;
  if (!computedExpiresAt && pass.createdAt) {
    computedExpiresAt = new Date(pass.createdAt);
    computedExpiresAt.setDate(computedExpiresAt.getDate() + 30);
  }

  const isExhausted = pass.usesLeft <= 0;
  const isCurrentlyExpired = computedExpiresAt ? new Date() > computedExpiresAt : false;

  // Fetch available movie greetings to populate the dropdown
  const greetings = await prisma.movieGreeting.findMany({
    select: { movieName: true },
    where: { movieName: { not: 'default' } },
    orderBy: { createdAt: 'desc' }
  });
  const availableMovies = greetings.map((g: any) => g.movieName);

  return (
    <div className="container" style={{ maxWidth: '600px', margin: '4rem auto' }}>
      <div className="portal-card animate-fade-in text-center">
        <h1 className="portal-header justify-center">📷 Pass Validation</h1>
        
        <div className="mb-2rem mt-2rem text-left" style={{ padding: '1.5rem', background: 'var(--background)', borderRadius: '12px' }}>
          <h2 className="mb-0-5rem" style={{ fontSize: '1.5rem' }}>{pass.name}</h2>
          <p className="text-muted">{pass.email}</p>
          <p className="text-muted">Phone: {pass.phone}</p>
          <div className="mt-1rem" style={{ padding: '0.5rem', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', display: 'inline-block' }}>
            <span style={{ color: '#fbbf24', fontWeight: 'bold' }}>Valid Thru: </span>
            {computedExpiresAt ? computedExpiresAt.toLocaleDateString() : 'N/A'}
          </div>
        </div>

        <div className="mt-2rem" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div className="portal-stat">
            <div className="portal-stat-value">{pass.totalLimit}</div>
            <div className="portal-stat-label">Total Uses</div>
          </div>
          <div className="portal-stat">
            <div className="portal-stat-value" style={{ color: isExhausted ? 'var(--danger)' : 'var(--success)' }}>
              {pass.usesLeft}
            </div>
            <div className="portal-stat-label">Remaining</div>
          </div>
        </div>

        <div className="mt-2rem">
          {isCurrentlyExpired ? (
            <>
              <ScanFeedback isValid={false} message="Pass Expired" />
              <div style={{ padding: '1rem', background: 'rgba(239, 68, 68, 0.2)', color: '#f87171', borderRadius: '8px', fontWeight: 'bold', border: '1px solid #ef4444' }}>
                🚨 PASS EXPIRED
              </div>
            </>
          ) : isExhausted ? (
            <>
              <ScanFeedback isValid={false} message="Uses Exhausted" />
              <div style={{ padding: '1rem', background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', borderRadius: '8px', fontWeight: 'bold' }}>
                Pass limit exhausted. Cannot mark as used.
              </div>
            </>
          ) : (
            <>
              <ScanFeedback isValid={true} message="Pass Valid!" />
              <ScanAction passId={pass.id} usesLeft={pass.usesLeft} availableMovies={availableMovies} />
            </>
          )}
        </div>

        <div style={{ marginTop: '3rem', textAlign: 'left' }}>
          <h3 style={{ marginBottom: '1.5rem', color: '#e5e7eb', fontSize: '1.25rem', fontWeight: '600' }}>Usage History</h3>
          {pass.usageLogs.length === 0 ? (
            <p style={{ color: '#6b7280', fontStyle: 'italic' }}>No usage history yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', position: 'relative' }}>
              <div style={{ position: 'absolute', top: 0, bottom: 0, left: '11px', width: '2px', background: 'rgba(255,255,255,0.1)' }}></div>
              {pass.usageLogs.map((log: any, index: number) => (
                <div key={log.id} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start', position: 'relative', zIndex: 1 }}>
                  <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: index === 0 ? 'var(--success)' : 'rgba(255,255,255,0.1)', border: `4px solid var(--background)`, flexShrink: 0, marginTop: '0.25rem' }}></div>
                  <div style={{ background: 'rgba(0,0,0,0.3)', padding: '1rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)', flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                      <span style={{ fontWeight: '600', color: '#f3f4f6' }}>{log.movieName || 'Movie Entry'}</span>
                      <span style={{ fontSize: '0.85rem', color: 'var(--primary)' }}>{log.showTime || 'N/A'}</span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#9ca3af' }}>{new Date(log.usedAt).toLocaleString()}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
