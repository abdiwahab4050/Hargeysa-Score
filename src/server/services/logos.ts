import 'server-only';
import { createServiceClient } from '@/lib/supabase/server';
import type { Staff } from '../auth';
import { AppError, run } from '../errors';

const MAX_BYTES = 1024 * 1024;
const TYPES = [
  { mime: 'image/png', extension: 'png', matches: (b: Uint8Array) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  { mime: 'image/jpeg', extension: 'jpg', matches: (b: Uint8Array) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { mime: 'image/webp', extension: 'webp', matches: (b: Uint8Array) => String.fromCharCode(...b.slice(0, 4), ...b.slice(8, 12)) === 'RIFFWEBP' },
];

/** Stores or removes a team logo. The type is read from the file itself, not from its name. */
export async function setTeamLogo({ db }: Staff, teamId: string, file: File | null) {
  const team = await run(db.from('teams').select('id, logo_path').eq('id', teamId).single());
  const storage = createServiceClient().storage.from('team-logos');
  let path: string | null = null;
  if (file) {
    if (file.size > MAX_BYTES) throw new AppError(413, 'The logo can be at most 1 MB.');
    const bytes = new Uint8Array(await file.arrayBuffer());
    const type = TYPES.find((t) => t.matches(bytes));
    if (!type) throw new AppError(422, 'The logo must be a PNG, JPEG or WebP image.');
    // Prove write access before touching storage.
    await run(db.from('teams').update({ logo_path: team.logo_path }).eq('id', teamId).select('id').single());
    path = `${teamId}/${crypto.randomUUID()}.${type.extension}`;
    const { error } = await storage.upload(path, bytes, { contentType: type.mime });
    if (error) throw error;
  }
  await run(db.from('teams').update({ logo_path: path }).eq('id', teamId).select('id').single());
  if (team.logo_path) await storage.remove([team.logo_path]);
}
