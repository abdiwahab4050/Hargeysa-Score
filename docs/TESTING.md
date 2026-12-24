# Testing

| Command | Covers | Needs |
| --- | --- | --- |
| `bun run test` | Standings, scheduling, suspensions, squads | Nothing |
| `bun run test:integration` | API, permissions, conflicts, rate limits | Local Supabase and the website running |
| `bun run test:e2e` | A whole season through the screens, access, exports, password reset, and every screen on phone, tablet and desktop with accessibility checks | The same, and a browser |

The last two add their own records and refuse to run against anything but a local Supabase. Clean up with
`bun run db:reset`.

```bash
bun run db:start && bun run db:reset
bun run build && bun run start      # in a second terminal
bunx playwright install chromium    # once
bun run test:integration
bun run test:e2e
```

`APP_URL` in `.env.local` must be the address the website runs on. To use a browser you already have, set
`CHROMIUM_PATH`. Many runs in a row can reach the login limit: wait 15 minutes or reset the database.
