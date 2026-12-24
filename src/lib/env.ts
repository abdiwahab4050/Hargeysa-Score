import 'server-only';
import { z } from 'zod';

const schema = z.object({
  SUPABASE_URL: z.url(),
  SUPABASE_PUBLISHABLE_KEY: z.string().min(20),
  SUPABASE_SECRET_KEY: z.string().min(20),
  APP_URL: z.url().transform((url) => url.replace(/\/+$/, '')),
});

let cached: z.infer<typeof schema> | undefined;

/** Reads configuration on first use, so a build does not need live credentials. */
export function env() {
  if (!cached) {
    const result = schema.safeParse(process.env);
    if (!result.success) {
      const names = result.error.issues.map((issue) => issue.path.join('.')).join(', ');
      throw new Error(`Missing or invalid environment variables: ${names}. See .env.example.`);
    }
    cached = result.data;
  }
  return cached;
}
