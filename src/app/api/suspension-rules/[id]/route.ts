import { suspensionRulesSchema } from '@/domain/validation';
import { staffRoute } from '@/server/http';
import { saveSuspensionRules } from '@/server/services/league';

export const PUT = staffRoute({ role: 'league_manager', body: suspensionRulesSchema }, ({ staff, id, body }) =>
  saveSuspensionRules(staff, id, body)
);
