import type { Metadata } from 'next';
import { SuperAdminDashboard } from '@/components/admin/SuperAdminDashboard';
import { LeagueProvider } from '@/context/LeagueContext';
import { openDashboard } from '@/server/dashboard';

export const metadata: Metadata = { title: 'System Admin Dashboard', robots: { index: false } };

export default async function Page() {
  return (
    <LeagueProvider initial={await openDashboard('system_admin')}>
      <SuperAdminDashboard />
    </LeagueProvider>
  );
}
