import 'server-only';
import type { PostgrestError } from '@supabase/supabase-js';

/** An error whose message is safe and useful to show to the person. */
export class AppError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly fields?: Record<string, string>
  ) {
    super(message);
  }
}

const DUPLICATES: Record<string, string> = {
  profiles_email_key: 'An account with this email already exists.',
  districts_name_key: 'A district with this name already exists.',
  districts_code_key: 'A district with this code already exists.',
  stadiums_name_key: 'A stadium with this name already exists.',
  competitions_name_season_key: 'This competition already exists for that season.',
  teams_name_key: 'A team with this name is already registered in this competition.',
  coaches_one_head_per_team: 'This team already has a head coach.',
};

/** Translates database errors. Anything unknown stays hidden and is logged on the server. */
export function fromDatabase(error: PostgrestError): Error {
  switch (error.code) {
    case 'HS001':
      return new AppError(422, error.message);
    case 'HS002':
      return new AppError(409, error.message);
    case 'HS003':
    case '42501':
      return new AppError(403, error.code === 'HS003' ? error.message : 'You are not allowed to do this.');
    case 'HS004':
      return new AppError(404, error.message);
    case 'PGRST116':
      return new AppError(404, 'This record does not exist or is not assigned to you.');
    case '23P01':
      return new AppError(409, 'The stadium already hosts another match at that time.');
    case '23505': {
      const name = Object.keys(DUPLICATES).find((key) => error.message.includes(key));
      return new AppError(409, name ? DUPLICATES[name] : 'This record already exists.');
    }
    case '23503':
      return new AppError(409, 'This record is linked to other records, or a linked record no longer exists.');
    case '23514':
    case '23502':
    case '22P02':
    case '22003':
      return new AppError(422, 'Some of the values are not valid. Check the form and try again.');
    default:
      return new Error(`Database error ${error.code}: ${error.message}`);
  }
}

/** Unwraps a Supabase response, throwing on error. */
export async function run<T>(query: PromiseLike<{ data: T; error: PostgrestError | null }>): Promise<NonNullable<T>> {
  const { data, error } = await query;
  if (error) throw fromDatabase(error);
  return data as NonNullable<T>;
}
