import { managerSchema } from '@/domain/validation';
import { staffRoute } from '@/server/http';
import { updateManager } from '@/server/services/admin';

export const PUT = staffRoute({ role: 'system_admin', body: managerSchema }, ({ staff, id, body }) =>
  updateManager(staff, id, body)
);
