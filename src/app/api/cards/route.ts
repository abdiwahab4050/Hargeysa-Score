import { cardSchema } from '@/domain/validation';
import { staffRoute } from '@/server/http';
import { recordCard } from '@/server/services/league';

export const POST = staffRoute({ role: 'league_manager', body: cardSchema }, ({ staff, body }) =>
  recordCard(staff, body)
);
