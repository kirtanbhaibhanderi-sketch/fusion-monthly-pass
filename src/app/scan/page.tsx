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
    const sysSettings = await prisma.systemSettings.findUnique({ where: { id: 'global' } });
    const validityDays = sysSettings?.passValidityDays ?? 30;
    computedExpiresAt = new Date(pass.createdAt);
    computedExpiresAt.setDate(computedExpiresAt.getDate() + validityDays);
  }

  const isExhausted = pass.usesLeft <= 0;
  const isCurrentlyExpired = computedExpiresAt ? new Date() > computedExpiresAt : false;

  // Check if pass was already used today in IST (India Standard Time)
  const recentUsage = pass.usageLogs && pass.usageLogs.length > 0
    ? [...pass.usageLogs].sort((a: any, b: any) => new Date(b.usedAt).getTime() - new Date(a.usedAt).getTime())[0]
    : null;

  const usedToday = recentUsage ? (
    new Date(recentUsage.usedAt).toLocaleDateString("en-IN", { timeZone: 'Asia/Kolkata' }) ===
    new Date().toLocaleDateString("en-IN", { timeZone: 'Asia/Kolkata' })
  ) : false;

  // Fetch available movie greetings to populate the dropdown
  const greetings = await prisma.movieGreeting.findMany({
    select: { movieName: true },
    where: { movieName: { not: 'default' } },
    orderBy: { createdAt: 'desc' }
  });
  const availableMovies = greetings.map((g: any) => g.movieName);

  return (
    <div className="container scan-style-1">
      <div className="portal-card animate-fade-in text-center" style={{ position: 'relative' }}>
        <a href="/cashier" style={{ position: 'absolute', top: '1.5rem', left: '1.5rem', color: '#94a3b8', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', fontWeight: 'bold', zIndex: 10 }}>
          <span>←</span> Back
        </a>
        <h1 className="portal-header justify-center" style={{ marginTop: '1rem' }}>📷 Pass Validation</h1>
        
        <div className="mb-2rem mt-2rem text-left scan-style-2">
          <h2 className="mb-0-5rem scan-style-3">{pass.name}</h2>
          <p className="text-muted">{pass.email}</p>
          <p className="text-muted">Phone: {pass.phone}</p>
          <div className="mt-1rem scan-style-4">
            <span className="scan-style-5">Valid Thru: </span>
            {computedExpiresAt ? computedExpiresAt.toLocaleDateString() : 'N/A'}
          </div>
        </div>

        <div className="mt-2rem scan-style-6">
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
              <div className="scan-style-7">
                🚨 PASS EXPIRED
              </div>
            </>
          ) : isExhausted ? (
            <>
              <ScanFeedback isValid={false} message="Uses Exhausted" />
              <div className="scan-style-8">
                Pass limit exhausted. Cannot mark as used.
              </div>
            </>
          ) : usedToday ? (
            <>
              <ScanFeedback isValid={false} message="Used Today" />
              <div style={{ background: 'rgba(239, 68, 68, 0.15)', color: '#f87171', border: '1px solid rgba(239, 68, 68, 0.3)', padding: '1.25rem 1.5rem', borderRadius: '14px', textAlign: 'center', fontWeight: 'bold', fontSize: '1rem', lineHeight: '1.5' }}>
                🛑 DAILY LIMIT REACHED: This pass has already been used today (1 ticket per day limit). Please try again tomorrow!
              </div>
            </>
          ) : (
            <>
              <ScanFeedback isValid={true} message="Pass Valid!" />
              <ScanAction passId={pass.id} usesLeft={pass.usesLeft} availableMovies={availableMovies} />
            </>
          )}
        </div>

        <div className="scan-style-9">
          <h3 className="scan-style-10">Usage History</h3>
          {pass.usageLogs.length === 0 ? (
            <p className="scan-style-11">No usage history yet.</p>
          ) : (
            <div className="scan-style-12">
              <div className="scan-style-13"></div>
              {pass.usageLogs.map((log: any, index: number) => (
                <div key={log.id} className="scan-style-14">
                  <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: index === 0 ? 'var(--success)' : 'rgba(255,255,255,0.1)', border: `4px solid var(--background)`, flexShrink: 0, marginTop: '0.25rem' }}></div>
                  <div className="scan-style-15">
                    <div className="scan-style-16">
                      <span className="scan-style-17">{log.movieName || 'Movie Entry'}</span>
                      <span className="scan-style-18">{log.showTime || 'N/A'} {log.seatNumber ? `• Seat: ${log.seatNumber}` : ''}</span>
                    </div>
                    <div className="scan-style-19">{new Date(log.usedAt).toLocaleString()}</div>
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
