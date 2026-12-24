# HargeisaScore

Football league management for Hargeisa: a public website for supporters, and private dashboards for the
people who run the competitions.

| Who | What they can do |
| --- | --- |
| **Visitors** (no login) | See teams, fixtures, results, standings, statistics and announcements |
| **League Manager** | Run the assigned competitions: teams, coaches, fixtures, results, cards, suspensions, announcements, reports |
| **System Admin** | Manage competitions, districts, stadiums, League Managers and settings; read the activity log |

Coaches, players and stadium administrators are records only. They have no login.

**Built with** Next.js 16, React 19, TypeScript, Tailwind CSS 4 and Supabase (Postgres, sign-in, file storage).

## Run it on your computer

You need [Bun](https://bun.sh), Node.js 20.9 or newer, and Docker (for the local Supabase).

```bash
bun install
bun run db:start                 # prints the local addresses and keys
cp .env.example .env.local       # fill in the keys that were printed
bun run db:reset                 # creates the tables
bun run demo:seed                # optional: sample leagues and accounts
bun run dev                      # http://localhost:3000
```

`demo:seed` writes random passwords for the sample accounts to `.credentials/accounts.txt`, which Git ignores.
To start without sample data, create only an admin:

```bash
bun run admin:create -- --email you@example.com --name "Your Name"
```

Emails sent on your computer do not leave it. Read them at http://127.0.0.1:54324.

## Commands

| Command | Purpose |
| --- | --- |
| `bun run dev` | Development server |
| `bun run build`, `bun run start` | Production build and server |
| `bun run typecheck`, `bun run lint` | Static checks |
| `bun run test` | Tests of the league rules |
| `bun run test:integration` | Tests of the API and database permissions |
| `bun run test:e2e` | Browser tests |
| `bun run db:types` | Regenerate `src/types/database.ts` after a migration |

## More

- [How it is built](docs/ARCHITECTURE.md)
- [Putting it online](docs/DEPLOYMENT.md)
- [Testing](docs/TESTING.md)
- [Original design briefs](docs/design)
