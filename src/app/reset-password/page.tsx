import type { Metadata } from 'next';
import { ResetPasswordPage } from '@/components/auth/ResetPasswordPage';

export const metadata: Metadata = { title: 'New password', robots: { index: false }, referrer: 'no-referrer' };

export default async function Page({ searchParams }: { searchParams: Promise<{ token_hash?: string | string[] }> }) {
  const { token_hash: token } = await searchParams;
  return <ResetPasswordPage tokenHash={typeof token === 'string' ? token : ''} />;
}
