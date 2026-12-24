import type { Metadata } from 'next';
import { connection } from 'next/server';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { PublicNotice, PublicWebsite } from '@/components/public/PublicWebsite';
import { loadPublicSnapshot } from '@/server/snapshots';

const TITLES: Record<string, string> = {
  teams: 'Teams', fixtures: 'Fixtures', results: 'Results', standings: 'Standings',
  statistics: 'Statistics', announcements: 'Announcements',
};
type Props = { params: Promise<{ page?: string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { page } = await params;
  return page ? { title: TITLES[page[0]] } : {};
}

export default async function PublicPage({ params }: Props) {
  const { page } = await params;
  if (page && (page.length > 1 || !TITLES[page[0]])) notFound();
  await connection();
  const snapshot = await loadPublicSnapshot();
  if (!snapshot.settings.publicPortalEnabled) {
    return <PublicNotice title="We will be back soon" text="The public website is closed for now. Please check again later." />;
  }
  return (
    <Suspense>
      <PublicWebsite data={snapshot} />
    </Suspense>
  );
}
