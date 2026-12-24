import { conflictSchema } from '@/domain/validation';
import { staffRoute } from '@/server/http';
import { checkConflicts } from '@/server/services/league';

export const POST = staffRoute({ role: 'league_manager', body: conflictSchema }, ({ staff, body }) =>
  checkConflicts(staff, body)
);
