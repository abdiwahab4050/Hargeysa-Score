import { announcementSchema } from '@/domain/validation';
import { staffRoute } from '@/server/http';
import { saveAnnouncement } from '@/server/services/league';

export const POST = staffRoute({ role: 'league_manager', body: announcementSchema }, ({ staff, body }) => saveAnnouncement(staff, null, body));
