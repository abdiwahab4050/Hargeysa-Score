# How HargeisaScore is built

```
Browser ──> Next.js server ──> Supabase (Postgres + sign-in + logo files)
            checks origin,      checks permissions again (row level security)
            session, role,      and enforces the league rules (triggers, functions)
            input
```

The browser never talks to Supabase and holds no keys. It only loads logo images from the public logo bucket.

## Where things are

| Path | Contents |
| --- | --- |
| `src/app` | Pages and API routes. Routes are thin: they check the request and call a service |
| `src/server` | Server-only code: session, permissions, error handling, `services/` |
| `src/domain` | Rules without side effects: standings, scheduling, suspensions, validation, reports |
| `src/components` | Screens: `public`, `auth`, `admin`, `manager`, `shared` |
| `src/context/LeagueContext.tsx` | Data of the signed-in person, reloaded from the server after each change |
| `src/proxy.ts` | Sends visitors without a session from the dashboards to the login page |
| `supabase/migrations` | Tables, rules and permissions, in that order |
| `scripts` | Create an admin, load sample data |

## League rules

- **Time zone.** All dates and times are Hargeisa time (UTC+3).
- **Clashes.** A match occupies its stadium and both teams for the match duration plus the buffer from System
  Settings. The database refuses overlapping matches, also when two people save at the same moment. Postponed and
  cancelled matches occupy nothing.
- **Results.** Only after kickoff. A match becomes *Played* only by confirming a result. There can never be more
  scorers than goals. A drawn knockout match needs penalties.
- **Standings.** 3 points for a win and 1 for a draw, ordered by points, goal difference, then goals scored.
  Calculated from confirmed results, never typed in. Knockout matches do not count.
- **Generator.** Round-robin: each pair of teams once. Knockout: one round at a time. Group + knockout: draws groups,
  then sends the top two of each group on.
- **Suspensions.** Worked out from the cards and the policy of each competition.
- **Squads and line-ups** are optional. The total number of players is the official figure.

## Security

| Risk | Protection |
| --- | --- |
| Stolen passwords | Hashed by Supabase Auth. At least 8 characters with letters and numbers |
| Password guessing | 8 attempts per email and address in 15 minutes |
| Access to other leagues | Role check on the server, then row level security in the database |
| Suspended staff | Checked on every request, not only at login |
| Stolen sessions | `HttpOnly`, `SameSite=Lax` cookies, `Secure` on HTTPS |
| Cross-site requests | Changes are accepted only from the website's own address (`APP_URL`) |
| Script injection | React escapes all text; a content security policy limits scripts |
| SQL injection | Queries are parameterised; every request body is validated with zod |
| Harmful uploads | Logos: PNG, JPEG or WebP, checked by content, up to 1 MB |
| Leaking details in errors | People see a short explanation; details stay in the server log |
| Accountability | Database triggers write each change to the activity log |

Nobody can create an account on the website. System Admins are added with `admin:create`, League Managers by a
System Admin.

## Changing the database

Add a file with `bunx supabase migration new <name>`; never edit one that is already online. Then run
`bun run db:reset` and `bun run db:types`.
