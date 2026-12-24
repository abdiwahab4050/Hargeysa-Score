import { announcementSchema } from '@/domain/validation';
import { staffRoute } from '@/server/http';
import { saveAnnouncement } from '@/server/services/league';

export const PUT = staffRoute({ role: 'league_manager', body: announcementSchema }, ({ staff, id, body }) => saveAnnouncement(staff, id, body));
