import { generateSchema } from '@/domain/validation';
import { staffRoute } from '@/server/http';
import { generateFixtures } from '@/server/services/league';

export const POST = staffRoute({ role: 'league_manager', body: generateSchema }, ({ staff, body }) =>
  generateFixtures(staff, body)
);
