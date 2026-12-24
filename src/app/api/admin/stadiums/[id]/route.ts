import { stadiumSchema } from '@/domain/validation';
import { staffRoute } from '@/server/http';
import { saveStadium } from '@/server/services/admin';

export const PUT = staffRoute({ role: 'system_admin', body: stadiumSchema }, ({ staff, id, body }) => saveStadium(staff, id, body));
