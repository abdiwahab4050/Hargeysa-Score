import { teamSchema } from '@/domain/validation';
import { staffRoute } from '@/server/http';
import { saveTeam } from '@/server/services/league';

export const POST = staffRoute({ role: 'league_manager', body: teamSchema }, ({ staff, body }) => saveTeam(staff, null, body));
