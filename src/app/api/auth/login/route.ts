import { loginSchema } from '@/domain/validation';
import { clientIp, publicRoute, readJson } from '@/server/http';
import { signIn } from '@/server/services/accounts';

export const POST = publicRoute(async (request) => signIn(await readJson(request, loginSchema), clientIp(request)));
