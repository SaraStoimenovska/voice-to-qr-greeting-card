# Voice Message QR
 
Turn a short voice recording into a QR code. Whoever scans it sees your greeting card and hears your voice, with no app to install.
 
**Live demo:** https://sarastoimenovska.github.io/voice-to-qr-greeting-card/
 
## Features
 
- Record up to 30 seconds in the browser, with a timer
- Optional To, From and message fields
- Greeting card templates: Birthday, Love, Elegant, Festive, Thank you, Congratulations
- Live card preview with a waveform player
- Share or download the QR code, or copy the link
- Recipients can download the message as a card video (MP4 where the browser supports it, otherwise WebM) or as MP3
- Cloudflare Turnstile check before anything is saved
- Macedonian and English; recipients see the sender’s language
 
## Tech stack
 
React, TypeScript, Vite, Vitest, Supabase (Storage, Postgres, Edge Functions), Cloudflare Turnstile
 
There is also a React Native (Expo) app for creating messages. It uses the same backend, and its QR codes open this web app.
 
## Run locally
 
```bash
npm install
npm run dev
```
 
Create `.env.local` in the project root:
 
```dotenv
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
VITE_TURNSTILE_SITE_KEY=your-site-key
```
 
These values are public. Never put a secret key in a `VITE_` variable.
 
## Tests
 
```bash
npm test
node --env-file=.env.local scripts/check-uploads.mjs   # both direct writes should be refused
```
 
## Backend setup
 
1. In Supabase Storage, create a **public** bucket named `messages` (limit: 2 MB, `audio/*`).
2. Run in the SQL Editor:
 
```sql
create table public.messages (
  id uuid primary key,
  audio_path text not null check (char_length(audio_path) <= 60),
  to_name text check (char_length(to_name) <= 40),
  from_name text check (char_length(from_name) <= 40),
  body text check (char_length(body) <= 200),
  template text check (template in ('birthday','love','elegant','festive','thanks','congrats')),
  language text not null default 'en' check (language in ('en','mk')),
  created_at timestamptz not null default now()
);
 
alter table public.messages enable row level security;
grant insert on public.messages to service_role;
 
create function public.get_message(message_id uuid)
returns table (audio_path text, to_name text, from_name text, body text, template text, language text)
language sql security definer set search_path = ''
as $$
  select m.audio_path, m.to_name, m.from_name, m.body, m.template, m.language
  from public.messages m where m.id = message_id;
$$;
 
grant execute on function public.get_message(uuid) to anon;
```
 
3. Create a Turnstile widget in Cloudflare and add your hostnames (including `localhost`).
4. Add `TURNSTILE_SECRET_KEY` under Supabase **Edge Functions → Secrets**.
5. Deploy the function:
 
```bash
npx supabase login
npx supabase functions deploy create-message --project-ref your-project-ref --no-verify-jwt --use-api
```
 
## Deployment
 
Pushing to `main` runs the tests and, if they pass, deploys to GitHub Pages through `.github/workflows/deploy.yml`. Add the three `VITE_` values as repository variables under **Settings → Secrets and variables → Actions**, and set **Settings → Pages → Source** to **GitHub Actions**.
 
## Privacy
 
Anyone who has a message's link or QR code can see the card, play the recording and download it.
 