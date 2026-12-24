import 'server-only';
import { cache } from 'react';
import { createStaffClient, type Db } from '@/lib/supabase/server';
import type { AuthUser } from '@/types/league';

export interface Staff {
  user: AuthUser;
  db: Db;
}

/** The signed-in, active staff member, or null. The token is verified by the auth server. */
export const getStaff = cache(async (): Promise<Staff | null> => {
  const db = await createStaffClient();
  const { data } = await db.auth.getUser();
  if (!data.user) return null;
  const { data: profile } = await db
    .from('profiles')
    .select('id, role, full_name, email, status')
    .eq('id', data.user.id)
    .maybeSingle();
  if (!profile || profile.status !== 'Active') return null;
  return {
    db,
    user: { id: profile.id, role: profile.role, fullName: profile.full_name, email: profile.email },
  };
});

export const homeFor = (role: AuthUser['role']) => (role === 'system_admin' ? '/admin' : '/manager');
