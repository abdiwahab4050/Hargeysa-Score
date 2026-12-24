import { staffRoute } from '@/server/http';
import { loadStaffSnapshot } from '@/server/snapshots';

export const GET = staffRoute({}, ({ staff }) => loadStaffSnapshot(staff));
