import { supabase } from './supabase';
import type { TemplateName } from '../shared/templates';

type NewMessage = { blob: Blob; to: string; from: string; message: string; template?: TemplateName; token: string };

export async function saveMessage({ blob, to, from, message, template, token }: NewMessage): Promise<string> {
  const form = new FormData();
  form.append('audio', blob, 'recording');
  form.append('to', to);
  form.append('from', from);
  form.append('message', message);
  form.append('template', template ?? '');
  form.append('token', token);

  const { data, error } = await supabase.functions.invoke('create-message', { body: form });
  if (error) throw error;
  return data.id;
}

export async function getMessage(id: string) {
  const { data, error } = await supabase.rpc('get_message', { message_id: id });
  if (error) throw error;
  const row = data?.[0];
  if (!row) throw new Error('Message not found');

  return {
    to: (row.to_name ?? '') as string,
    from: (row.from_name ?? '') as string,
    message: (row.body ?? '') as string,
    template: (row.template ?? undefined) as TemplateName | undefined,
    audioUrl: supabase.storage.from('messages').getPublicUrl(row.audio_path).data.publicUrl,
  };
}
