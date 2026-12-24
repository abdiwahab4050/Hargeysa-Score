import { fixtureSchema } from '@/domain/validation';
import { staffRoute } from '@/server/http';
import { createFixture } from '@/server/services/league';

export const POST = staffRoute({ role: 'league_manager', body: fixtureSchema }, ({ staff, body }) =>
  createFixture(staff, body)
);
