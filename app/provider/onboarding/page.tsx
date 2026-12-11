import { redirect } from 'next/navigation';
import { ProviderApplicationForm } from '@/components/provider-application-form';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function ProviderOnboardingPage() {
  const user = await getSession();
  if (!user) redirect('/login?next=/provider/onboarding');
  if (user.role !== 'CUSTOMER') redirect('/dashboard');
  if (user.availableRoles.includes('PROVIDER')) redirect('/dashboard');
  return <ProviderApplicationForm />;
}
