import { newManagerSchema } from '@/domain/validation';
import { staffRoute } from '@/server/http';
import { registerManager } from '@/server/services/admin';

export const POST = staffRoute({ role: 'system_admin', body: newManagerSchema }, ({ staff, body }) =>
  registerManager(staff, body)
);
