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
      <div className="container" style={{ textAlign: 'center', marginTop: '4rem' }}>
        <h1 className="title" style={{ color: 'var(--danger)' }}>Unauthorized Access</h1>
        <p style={{ marginBottom: '2rem' }}>You must be logged in as Staff to validate passes.</p>
        <a href={`/login?redirect=${encodeURIComponent(`/scan?id=${id || ''}`)}`} className="btn btn-secondary">Go to Login</a>
      </div>
    );
  }


  if (!id) {
    return (
      <div className="container" style={{ textAlign: 'center', marginTop: '4rem' }}>
        <ScanFeedback isValid={false} message="Invalid QR Code" />
        <h1 className="title" style={{ color: 'var(--danger)' }}>Invalid QR Code</h1>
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
      <div className="container" style={{ textAlign: 'center', marginTop: '4rem' }}>
        <ScanFeedback isValid={false} message="Pass Not Found" />
        <h1 className="title" style={{ color: 'var(--danger)' }}>Pass Not Found</h1>
        <p>The scanned pass ID does not exist in the system.</p>
      </div>
    );
  }

  if (!pass.isPaid) {
    return (
      <div className="container" style={{ textAlign: 'center', marginTop: '4rem' }}>
        <ScanFeedback isValid={false} message="Pass Not Paid" />
        <h1 className="title" style={{ color: 'var(--danger)' }}>Pass Not Paid</h1>
        <p>This pass has not been paid for yet.</p>
      </div>
    );
  }

  const isExhausted = pass.usesLeft <= 0;

  return (
    <div className="container" style={{ maxWidth: '600px', margin: '4rem auto' }}>
      <div className="card animate-fade-in" style={{ textAlign: 'center' }}>
        <h1 className="title">Pass Validation</h1>
        
        <div style={{ margin: '2rem 0', padding: '1.5rem', background: 'var(--background)', borderRadius: '12px' }}>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>{pass.name}</h2>
          <p style={{ color: '#9ca3af' }}>{pass.email}</p>
          <p style={{ color: '#9ca3af' }}>Phone: {pass.phone}</p>
          <div style={{ marginTop: '1rem', padding: '0.5rem', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', display: 'inline-block' }}>
            <span style={{ color: '#fbbf24', fontWeight: 'bold' }}>Valid Thru: </span>
            {pass.expiresAt ? new Date(pass.expiresAt).toLocaleDateString() : 'N/A'}
          </div>
        </div>

        <div className="pass-stats">
          <div className="stat-box">
            <div className="stat-value">{pass.totalLimit}</div>
            <div className="stat-label">Total Uses</div>
          </div>
          <div className="stat-box">
            <div className="stat-value" style={{ color: isExhausted ? 'var(--danger)' : 'var(--primary)' }}>
              {pass.usesLeft}
            </div>
            <div className="stat-label">Remaining</div>
          </div>
        </div>

        <div style={{ marginTop: '2rem' }}>
          {(pass.expiresAt && new Date() > pass.expiresAt) ? (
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
              <ScanAction passId={pass.id} usesLeft={pass.usesLeft} />
            </>
          )}
        </div>

        <div style={{ marginTop: '3rem', textAlign: 'left' }}>
          <h3 style={{ marginBottom: '1rem', color: '#9ca3af' }}>Usage History</h3>
          {pass.usageLogs.length === 0 ? (
            <p style={{ color: '#6b7280' }}>No usage history yet.</p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {pass.usageLogs.map(log => (
                <li key={log.id} style={{ padding: '0.75rem', borderBottom: '1px solid var(--border)' }}>
                  Used on: {new Date(log.usedAt).toLocaleString()}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
