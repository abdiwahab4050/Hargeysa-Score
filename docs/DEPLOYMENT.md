# Putting HargeisaScore online

You need a Supabase project, an email service, and hosting for Next.js. The steps below use Vercel; any host that
runs Node.js 20.9 or newer works too.

## 1. Database

1. Create a project at [supabase.com](https://supabase.com). Choose the region nearest to your users.
2. Send the tables to it:

   ```bash
   bunx supabase login
   bunx supabase link --project-ref <your-project-ref>
   bunx supabase db push
   ```

3. Under **Authentication > Sign In / Providers**, turn off new user sign-ups, and set the minimum password length to 8
   with letters and digits.

## 2. Email for password resets

Supabase's built-in email is only for trying things out: it sends 2 messages an hour, and only to members of your
Supabase team. So connect your own email service (Resend, Postmark, SendGrid, Amazon SES or another SMTP service).

1. In the Supabase dashboard, open the **Authentication** settings and enter the details under **SMTP**.
2. Under **URL Configuration**, set the **Site URL** to your website's address, for example `https://example.com`.
3. Under **Emails**, open the **Reset password** template and paste the contents of `supabase/templates/recovery.html`.
   The standard template does not work with this website. On new free projects the template can only be changed after
   step 1.

## 3. Website

1. Import the GitHub repository in [Vercel](https://vercel.com). It recognises Next.js by itself. Check that your plan's
   terms allow the way you will use the site.
2. Add these environment variables **before the first build**. The security headers are created during the build, so
   build again after changing them.

   | Name | Value |
   | --- | --- |
   | `SUPABASE_URL` | Supabase > Project Settings > API |
   | `SUPABASE_PUBLISHABLE_KEY` | Same page, publishable key |
   | `SUPABASE_SECRET_KEY` | Same page, secret key. Full access: never share it, never commit it |
   | `APP_URL` | The exact public address, for example `https://example.com`, without a slash at the end |

   If `APP_URL` differs from the address people type, every login and every save is refused. This also applies to
   preview deployments, which have their own address.

3. Deploy.

### On your own server

`bun install`, `bun run build`, `bun run start`, behind a proxy with HTTPS. The login limit counts attempts per
network address, read from the **first** entry of `X-Forwarded-For`. Your proxy must therefore *replace* that header
with the visitor's address, not add to it. In nginx: `proxy_set_header X-Forwarded-For $remote_addr;`. Vercel already
does this.

## 4. First admin

Put the four values of the live project in `.env.local` on your own computer, then:

```bash
bun run admin:create -- --email you@example.com --name "Your Name"
```

The password is saved in `.credentials/accounts.txt`. Move it to a password manager, then put your local values back in
`.env.local`. Do not run `demo:seed` on the live project unless you want the sample leagues there. It refuses to run
once a competition exists.

## 5. Check

- [ ] Log in as the admin, then add a district, a stadium, a competition and a League Manager
- [ ] Use "Forgot Password?" and set a new password through the email
- [ ] Upload a team logo and see it on the public website
- [ ] Confirm a result and see the standings change

## Afterwards

- **Updates:** run `bunx supabase db push` first when there is a new migration, then deploy.
- **Backups:** check which backups your Supabase plan includes. A manual copy: `bunx supabase db dump --data-only -f backup.sql`.
- **A key has leaked:** create a new one in Supabase, update the environment variable, build again, delete the old one.
