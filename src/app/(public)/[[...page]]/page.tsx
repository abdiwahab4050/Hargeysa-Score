import type { Metadata } from 'next';
import { connection } from 'next/server';
import { notFound } from 'next/navigation';
import { cache, Suspense } from 'react';
import { PublicNotice, PublicWebsite } from '@/components/public/PublicWebsite';
import { loadPublicSnapshot } from '@/server/snapshots';

const TITLES: Record<string, string> = {
  teams: 'Teams', fixtures: 'Fixtures', results: 'Results', standings: 'Standings',
  statistics: 'Statistics', announcements: 'Announcements',
};
/** Read once per request, for the title and the page. */
const loadSnapshot = cache(loadPublicSnapshot);
type Props = { params: Promise<{ page?: string[] }> };

/** The team behind /teams/<id>, the only address with two parts. */
async function findTeam([section, id, ...rest]: string[]) {
  if (section !== 'teams' || rest.length > 0) return undefined;
  return (await loadSnapshot()).teams.find((team) => team.id === id);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { page } = await params;
  if (!page) return {};
  if (page.length > 1) {
    await connection();
    return { title: (await findTeam(page))?.name };
  }
  return { title: TITLES[page[0]] };
}

export default async function PublicPage({ params }: Props) {
  const { page } = await params;
  if (page && !TITLES[page[0]]) notFound();
  await connection();
  const snapshot = await loadSnapshot();
  if (!snapshot.settings.publicPortalEnabled) {
    return <PublicNotice title="We will be back soon" text="The public website is closed for now. Please check again later." />;
  }
  if (page && page.length > 1 && !(await findTeam(page))) notFound();
  return (
    <Suspense>
      <PublicWebsite data={snapshot} />
    </Suspense>
  );
}
