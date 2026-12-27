// Tries to write directly with the public key. Both attempts should be refused.
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_PUBLISHABLE_KEY);

const file = new Blob(['test'], { type: 'audio/mp4' });

const upload = await supabase.storage.from('messages')
  .upload(`security-test-${Date.now()}.m4a`, file, { contentType: 'audio/mp4' });
console.log('Storage:', upload.error?.message ?? 'OPEN - the upload succeeded');

const insert = await supabase.from('messages').insert({ id: crypto.randomUUID(), audio_path: 'security-test' });
console.log('Table:  ', insert.error?.message ?? 'OPEN - the insert succeeded');
