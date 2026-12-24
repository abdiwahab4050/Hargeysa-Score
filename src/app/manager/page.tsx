import type { Metadata } from 'next';
import { LeagueManagerDashboard } from '@/components/manager/LeagueManagerDashboard';
import { LeagueProvider } from '@/context/LeagueContext';
import { openDashboard } from '@/server/dashboard';

export const metadata: Metadata = { title: 'League Manager Dashboard', robots: { index: false } };

export default async function Page() {
  return (
    <LeagueProvider initial={await openDashboard('league_manager')}>
      <LeagueManagerDashboard />
    </LeagueProvider>
  );
}
