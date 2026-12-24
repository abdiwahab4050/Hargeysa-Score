import { forgotPasswordSchema } from '@/domain/validation';
import { clientIp, publicRoute, readJson } from '@/server/http';
import { requestPasswordReset } from '@/server/services/accounts';

export const POST = publicRoute(async (request) => {
  const { email } = await readJson(request, forgotPasswordSchema);
  await requestPasswordReset(email, clientIp(request));
});
