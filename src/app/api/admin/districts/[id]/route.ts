import { districtSchema } from '@/domain/validation';
import { staffRoute } from '@/server/http';
import { saveDistrict } from '@/server/services/admin';

export const PUT = staffRoute({ role: 'system_admin', body: districtSchema }, ({ staff, id, body }) => saveDistrict(staff, id, body));
