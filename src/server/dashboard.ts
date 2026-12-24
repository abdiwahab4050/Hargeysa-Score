import 'server-only';
import { redirect } from 'next/navigation';
import type { StaffRole, StaffSnapshot } from '@/types/league';
import { getStaff, homeFor } from './auth';
import { loadStaffSnapshot } from './snapshots';

/** Loads the first screen of a dashboard, or sends the person where they belong. */
export async function openDashboard(role: StaffRole): Promise<StaffSnapshot> {
  const staff = await getStaff();
  if (!staff) redirect('/login');
  if (staff.user.role !== role) redirect(homeFor(staff.user.role));
  return loadStaffSnapshot(staff);
}
