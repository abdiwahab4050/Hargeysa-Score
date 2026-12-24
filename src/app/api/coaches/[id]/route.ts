import { coachSchema } from '@/domain/validation';
import { staffRoute } from '@/server/http';
import { deleteCoach, saveCoach } from '@/server/services/league';

export const PUT = staffRoute({ role: 'league_manager', body: coachSchema }, ({ staff, id, body }) => saveCoach(staff, id, body));

export const DELETE = staffRoute({ role: 'league_manager' }, ({ staff, id }) => deleteCoach(staff, id));
