import { resetPasswordSchema } from '@/domain/validation';
import { clientIp, publicRoute, readJson } from '@/server/http';
import { resetPassword } from '@/server/services/accounts';

export const POST = publicRoute(async (request) =>
  resetPassword(await readJson(request, resetPasswordSchema), clientIp(request))
);
