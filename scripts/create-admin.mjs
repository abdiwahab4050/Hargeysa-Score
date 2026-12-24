// Creates a System Admin. This is the only way to create one: the website cannot.
// Usage: bun run admin:create -- --email someone@example.com --name "Full Name"
import { parseArgs } from 'node:util';
import { createStaff, rememberedPassword, serviceClient } from './lib.mjs';

const { values } = parseArgs({ options: { email: { type: 'string' }, name: { type: 'string' } } });
if (!values.email || !values.name) {
  console.error('Usage: bun run admin:create -- --email someone@example.com --name "Full Name"');
  process.exit(1);
}

const email = values.email.trim().toLowerCase();
const password = rememberedPassword('System Admin', email);
await createStaff(serviceClient(), { role: 'system_admin', email, fullName: values.name, password });
console.log(`System Admin ${email} created.`);
console.log('The password is saved in .credentials/accounts.txt. Move it to a password manager.');
