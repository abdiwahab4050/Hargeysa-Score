import { coachSchema } from '@/domain/validation';
import { staffRoute } from '@/server/http';
import { saveCoach } from '@/server/services/league';

export const POST = staffRoute({ role: 'league_manager', body: coachSchema }, ({ staff, body }) => saveCoach(staff, null, body));
