import { redirect } from 'next/navigation';
import { SupportReportForm } from '@/components/support-report-form';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function SupportReportPage() {
  const session = await getSession();
  if (!session) redirect('/login?next=/support/new');
  if (session.role !== 'CUSTOMER' && session.role !== 'PROVIDER') redirect('/admin');

  return (
    <main className="container support-report-page">
      <section className="panel support-report-panel">
        <div className="eyebrow">Help &amp; trust</div>
        <h1>Report an issue</h1>
        <p className="muted">Send a support case to the KAARIGAR team. Include a booking ID only if the issue relates to one of your bookings.</p>
        <SupportReportForm />
      </section>
    </main>
  );
}
