import { managerStatusSchema } from '@/domain/validation';
import { staffRoute } from '@/server/http';
import { setManagerStatus } from '@/server/services/admin';

export const PATCH = staffRoute({ role: 'system_admin', body: managerStatusSchema }, ({ staff, id, body }) =>
  setManagerStatus(staff, id, body.status)
);
