import { teamStatusSchema } from '@/domain/validation';
import { staffRoute } from '@/server/http';
import { setTeamStatus } from '@/server/services/league';

export const PATCH = staffRoute({ role: 'league_manager', body: teamStatusSchema }, ({ staff, id, body }) =>
  setTeamStatus(staff, id, body.status)
);
