import { competitionSchema } from '@/domain/validation';
import { staffRoute } from '@/server/http';
import { saveCompetition } from '@/server/services/admin';

export const POST = staffRoute({ role: 'system_admin', body: competitionSchema }, ({ staff, body }) => saveCompetition(staff, null, body));
