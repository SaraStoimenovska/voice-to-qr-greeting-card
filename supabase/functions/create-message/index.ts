import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: cors });

const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')!);
const admin = createClient(Deno.env.get('SUPABASE_URL')!, (keys.default ?? Object.values(keys)[0]) as string);

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);

  const form = await req.formData();
  const text = (name: string) => String(form.get(name) ?? '').trim() || null;

  // 1. Is the Turnstile token genuine?
  const check = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({
      secret: Deno.env.get('TURNSTILE_SECRET_KEY')!,
      response: text('token') ?? '',
    }),
  });
  if (!(await check.json()).success) return reply({ error: 'Verification failed' }, 403);

  // 2. Is it a small audio file?
  const audio = form.get('audio');
  if (!(audio instanceof File) || !['audio/mp4', 'audio/webm'].includes(audio.type) || audio.size > 2_000_000) {
    return reply({ error: 'Invalid recording' }, 400);
  }

  // 3. Save the file, then the row (the table checks text lengths and template)
  const path = `${crypto.randomUUID()}.${audio.type === 'audio/mp4' ? 'm4a' : 'webm'}`;
  const upload = await admin.storage.from('messages').upload(path, audio, { contentType: audio.type });
  if (upload.error) return reply({ error: 'Upload failed' }, 500);

  const id = crypto.randomUUID();
  const insert = await admin.from('messages').insert({
    id, audio_path: path, to_name: text('to'), from_name: text('from'),
    body: text('message'), template: text('template'),
    language: text('language') === 'mk' ? 'mk' : 'en',
  });
  if (insert.error) {
    console.error(insert.error);
    await admin.storage.from('messages').remove([path]);
    return reply({ error: 'Save failed' }, 500);
  }
  return reply({ id });
});
