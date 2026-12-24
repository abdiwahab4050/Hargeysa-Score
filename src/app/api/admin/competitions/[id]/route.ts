import { competitionSchema } from '@/domain/validation';
import { staffRoute } from '@/server/http';
import { saveCompetition } from '@/server/services/admin';

export const PUT = staffRoute({ role: 'system_admin', body: competitionSchema }, ({ staff, id, body }) => saveCompetition(staff, id, body));
