import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import type { z } from 'zod';
import { env } from '@/lib/env';
import type { StaffRole } from '@/types/league';
import { getStaff, type Staff } from './auth';
import { AppError } from './errors';

const MAX_BODY_BYTES = 200_000;

type Context = { params: Promise<Record<string, string> | undefined> };

/** Blocks cross-site requests: a browser always sends Origin with a state-changing fetch. */
export function assertSameOrigin(request: NextRequest) {
  const origin = request.headers.get('origin');
  if (!origin || origin !== new URL(env().APP_URL).origin) {
    throw new AppError(403, 'This request did not come from the HargeisaScore website.');
  }
}

export function clientIp(request: NextRequest): string {
  // Set by the hosting platform. See docs/DEPLOYMENT.md for self-hosting behind another proxy.
  return request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
}

export async function readJson<S extends z.ZodType>(request: NextRequest, schema: S): Promise<z.output<S>> {
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    throw new AppError(415, 'Expected JSON.');
  }
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) throw new AppError(413, 'The request is too large.');
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new AppError(400, 'The request is not valid JSON.');
  }
  const result = schema.safeParse(body);
  if (!result.success) {
    const fields: Record<string, string> = {};
    for (const issue of result.error.issues) fields[issue.path.join('.')] ??= issue.message;
    throw new AppError(422, result.error.issues[0].message, fields);
  }
  return result.data;
}

export function errorResponse(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json({ error: error.message, fields: error.fields }, { status: error.status });
  }
  const reference = crypto.randomUUID().slice(0, 8);
  console.error(`[${reference}]`, error);
  return NextResponse.json(
    { error: `Something went wrong on our side. Try again, or quote reference ${reference}.` },
    { status: 500 }
  );
}

/** Wraps a public POST endpoint. */
export const publicRoute =
  (handler: (request: NextRequest) => Promise<unknown>) => async (request: NextRequest) => {
    try {
      assertSameOrigin(request);
      return NextResponse.json((await handler(request)) ?? { ok: true });
    } catch (error) {
      return errorResponse(error);
    }
  };

/** Wraps a staff endpoint: same origin, active account, right role, valid body. */
export function staffRoute<S extends z.ZodType>(
  options: { role?: StaffRole; body?: S },
  handler: (input: { staff: Staff; body: z.output<S>; id: string; request: NextRequest }) => Promise<unknown>
) {
  return async (request: NextRequest, context: Context) => {
    try {
      if (request.method !== 'GET') assertSameOrigin(request);
      const staff = await getStaff();
      if (!staff) throw new AppError(401, 'Your session has ended. Sign in again.');
      if (options.role && staff.user.role !== options.role) {
        throw new AppError(403, 'Your account is not allowed to do this.');
      }
      const id = (await context.params)?.id ?? '';
      if (id && !/^[0-9a-f-]{36}$/i.test(id)) throw new AppError(404, 'Not found.');
      const body = (options.body ? await readJson(request, options.body) : undefined) as z.output<S>;
      return NextResponse.json((await handler({ staff, body, id, request })) ?? { ok: true });
    } catch (error) {
      return errorResponse(error);
    }
  };
}
