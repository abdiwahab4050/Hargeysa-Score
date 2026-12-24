import { AppError } from '@/server/errors';
import { staffRoute } from '@/server/http';
import { setTeamLogo } from '@/server/services/logos';

const MAX_REQUEST_BYTES = 1.2 * 1024 * 1024;

export const PUT = staffRoute({ role: 'league_manager' }, async ({ staff, id, request }) => {
  // Refuse oversized uploads before reading them.
  if (Number(request.headers.get('content-length') ?? Infinity) > MAX_REQUEST_BYTES) {
    throw new AppError(413, 'The logo can be at most 1 MB.');
  }
  const file = (await request.formData()).get('logo');
  if (!(file instanceof File)) throw new AppError(422, 'Choose an image file.');
  await setTeamLogo(staff, id, file);
});

export const DELETE = staffRoute({ role: 'league_manager' }, ({ staff, id }) => setTeamLogo(staff, id, null));
