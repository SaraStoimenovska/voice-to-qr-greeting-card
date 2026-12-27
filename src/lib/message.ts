import type { TextKey } from '../i18n/en';
import type { Language } from '../i18n/context';
import { supabase } from './supabase';
import type { TemplateName } from '../shared/templates';

type NewMessage = { blob: Blob; to: string; from: string; message: string; template?: TemplateName; token: string; language: Language };

const ERRORS: Record<string, TextKey> = {
  'Verification failed': 'verification_failed',
  'Invalid recording': 'invalid_recording',
  'Upload failed': 'upload_failed',
  'Save failed': 'save_failed',
};

// Returns a dictionary key, so the error follows the selected language
async function describe(error: { context?: unknown }): Promise<TextKey> {
  if (error.context instanceof Response) {
    const body = await error.context.json().catch(() => null);
    return ERRORS[body?.error] ?? 'something_went_wrong';
  }
  return 'couldnt_reach_server';
}

export async function saveMessage({ blob, to, from, message, template, token, language }: NewMessage): Promise<string> {
  const form = new FormData();
  form.append('audio', blob, 'recording');
  form.append('to', to);
  form.append('from', from);
  form.append('message', message);
  form.append('template', template ?? '');
  form.append('token', token);
  form.append('language', language);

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
    language: (row.language ?? 'en') as Language,
    audioUrl: supabase.storage.from('messages').getPublicUrl(row.audio_path).data.publicUrl,
  };
}
