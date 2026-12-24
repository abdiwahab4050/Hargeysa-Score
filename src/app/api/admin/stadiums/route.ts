import { stadiumSchema } from '@/domain/validation';
import { staffRoute } from '@/server/http';
import { saveStadium } from '@/server/services/admin';

export const POST = staffRoute({ role: 'system_admin', body: stadiumSchema }, ({ staff, body }) => saveStadium(staff, null, body));
