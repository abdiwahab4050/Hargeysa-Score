import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoginPage } from '@/components/auth/LoginPage';
import { getStaff, homeFor } from '@/server/auth';

export const metadata: Metadata = { title: 'Login', robots: { index: false } };

export default async function Page() {
  const staff = await getStaff();
  if (staff) redirect(homeFor(staff.user.role));
  return <LoginPage />;
}
