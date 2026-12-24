import { randomInt } from 'node:crypto';
import { appendFileSync, chmodSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const stateless = { auth: { persistSession: false, autoRefreshToken: false } };

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing. Fill in .env.local first (see .env.example).`);
  return value;
}

export const serviceClient = () => createClient(required('SUPABASE_URL'), required('SUPABASE_SECRET_KEY'), stateless);
export const publicClient = () => createClient(required('SUPABASE_URL'), required('SUPABASE_PUBLISHABLE_KEY'), stateless);

/** Unwraps a Supabase response, or stops the script with its message. */
export async function run(query) {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data;
}

/** A readable password of 16 characters without look-alikes such as 0 and O. */
function generatePassword() {
  const letters = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ';
  const digits = '23456789';
  const pick = (set, n) => Array.from({ length: n }, () => set[randomInt(set.length)]).join('');
  return [pick(letters, 4) + pick(digits, 1), pick(letters, 4), pick(letters, 4) + pick(digits, 1)].join('-');
}

const ACCOUNTS = '.credentials/accounts.txt';

/**
 * The password for an account, kept in .credentials/accounts.txt, which git ignores.
 * An account already listed there keeps its password when the database is rebuilt.
 */
export function rememberedPassword(role, email) {
  const lines = existsSync(ACCOUNTS) ? readFileSync(ACCOUNTS, 'utf8').split('\n') : [];
  const known = lines.map((line) => line.split('\t')).find((fields) => fields[1] === email);
  if (known) return known[2];
  const password = generatePassword();
  mkdirSync('.credentials', { recursive: true, mode: 0o700 });
  appendFileSync(ACCOUNTS, `${role}\t${email}\t${password}\n`);
  chmodSync(ACCOUNTS, 0o600);
  return password;
}

/** Creates a login and its staff profile together, or neither. */
export async function createStaff(service, { role, email, fullName, phone = '', password }) {
  const { user } = await run(service.auth.admin.createUser({ email, password, email_confirm: true }));
  try {
    await run(service.from('profiles').insert({ id: user.id, role, email, full_name: fullName, phone }));
  } catch (error) {
    await service.auth.admin.deleteUser(user.id);
    throw error;
  }
  return user.id;
}
