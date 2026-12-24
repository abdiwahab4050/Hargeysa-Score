import { fixtureUpdateSchema } from '@/domain/validation';
import { staffRoute } from '@/server/http';
import { updateFixture } from '@/server/services/league';

export const PUT = staffRoute({ role: 'league_manager', body: fixtureUpdateSchema }, ({ staff, id, body }) =>
  updateFixture(staff, id, body)
);
