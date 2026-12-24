import { teamSchema } from '@/domain/validation';
import { staffRoute } from '@/server/http';
import { saveTeam } from '@/server/services/league';

export const PUT = staffRoute({ role: 'league_manager', body: teamSchema }, ({ staff, id, body }) => saveTeam(staff, id, body));
