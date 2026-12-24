import { settingsSchema } from '@/domain/validation';
import { staffRoute } from '@/server/http';
import { saveSettings } from '@/server/services/admin';

export const PUT = staffRoute({ role: 'system_admin', body: settingsSchema }, ({ staff, body }) =>
  saveSettings(staff, body)
);
