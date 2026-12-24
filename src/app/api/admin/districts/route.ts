import { districtSchema } from '@/domain/validation';
import { staffRoute } from '@/server/http';
import { saveDistrict } from '@/server/services/admin';

export const POST = staffRoute({ role: 'system_admin', body: districtSchema }, ({ staff, body }) => saveDistrict(staff, null, body));
