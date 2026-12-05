# Body By Devin push server

A tiny Cloudflare Worker that buzzes the phone when a reminder is due, and keeps nudging (Bug me) until Done is tapped in the app.

**What it stores:** a random code per phone, that phone's push address, and the next 10 days of nudges (time, reminder name, one short line, which screen to open). No health data, nothing logged in the app.

**How it works:** the app sends a fresh nudge list whenever reminders change (tapping Done sends a list without that reminder's remaining nudges). Each phone gets its own Durable Object with an alarm set for its next nudge. The server makes its own push (VAPID) keys on first use, so there are no keys to manage.

## Setup (one time)
1. Free Cloudflare account. Open Workers & Pages once and pick a workers.dev subdomain.
2. Create an API token with the "Edit Cloudflare Workers" template.
3. In the GitHub repo: Settings > Secrets and variables > Actions, add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
4. Run the "Deploy push server" workflow (Actions tab), or push a change under `worker/`.
5. The server lives at `https://bbd-push.<subdomain>.workers.dev` (Devin's: `https://bbd-push.devindavis9129.workers.dev`, set as `PUSH_URL` in `src/features/reminders/push.ts`).

## Endpoints
- `GET /vapid`: the server's public push key.
- `POST /subscribe` `{ device, subscription }`
- `POST /plan` `{ device, nudges: [{ at, title, body, link, tag }] }` replaces the list.
- `POST /test` `{ device }` sends a test buzz now.
- `POST /forget` `{ device }` deletes everything for that phone.

POSTs are only accepted from the app's own site (`ALLOWED_ORIGINS` in wrangler.toml).
