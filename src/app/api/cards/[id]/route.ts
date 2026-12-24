import { staffRoute } from '@/server/http';
import { deleteCard } from '@/server/services/league';

export const DELETE = staffRoute({ role: 'league_manager' }, ({ staff, id }) =>
  deleteCard(staff, id)
);
