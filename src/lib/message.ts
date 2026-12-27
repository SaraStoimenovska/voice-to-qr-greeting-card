import { supabase } from './supabase';
import type { TemplateName } from '../shared/templates';

type NewMessage = { blob: Blob; to: string; from: string; message: string; template?: TemplateName; token: string };

const MESSAGES: Record<string, string> = {
  'Verification failed': 'Verification failed. Complete the check and try again.',
  'Invalid recording': 'This recording can’t be used. Please record it again.',
  'Upload failed': 'The audio didn’t upload. Please try again.',
  'Save failed': 'The message couldn’t be saved. Please try again.',
};

// FunctionsHttpError keeps the function's response in `context`
async function describe(error: { context?: unknown }) {
  if (error.context instanceof Response) {
    const body = await error.context.json().catch(() => null);
    return MESSAGES[body?.error] ?? 'Something went wrong on the server. Please try again.';
  }
  return 'Couldn’t reach the server. Check your connection and try again.';
}

export async function saveMessage({ blob, to, from, message, template, token }: NewMessage): Promise<string> {
  const form = new FormData();
  form.append('audio', blob, 'recording');
  form.append('to', to);
  form.append('from', from);
  form.append('message', message);
  form.append('template', template ?? '');
  form.append('token', token);

  const { data, error } = await supabase.functions.invoke('create-message', { body: form });
  if (error) throw new Error(await describe(error));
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
