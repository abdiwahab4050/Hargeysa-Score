import { publicRoute } from '@/server/http';
import { signOut } from '@/server/services/accounts';

export const POST = publicRoute(signOut);
