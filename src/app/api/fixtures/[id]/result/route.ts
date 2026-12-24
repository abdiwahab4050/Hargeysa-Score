import { resultSchema } from '@/domain/validation';
import { staffRoute } from '@/server/http';
import { confirmResult } from '@/server/services/league';

export const PUT = staffRoute({ role: 'league_manager', body: resultSchema }, ({ staff, id, body }) =>
  confirmResult(staff, id, body)
);
