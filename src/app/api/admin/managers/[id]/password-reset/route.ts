import { staffRoute } from '@/server/http';
import { resetManagerPassword } from '@/server/services/admin';

export const POST = staffRoute({ role: 'system_admin' }, ({ staff, id }) =>
  resetManagerPassword(staff, id)
);
