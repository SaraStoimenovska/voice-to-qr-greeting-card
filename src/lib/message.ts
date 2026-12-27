import type { TemplateName } from "../shared/templates";
import { supabase } from "./supabase";

type NewMessage = {
  blob: Blob;
  to: string;
  from: string;
  message: string;
  template?: TemplateName;
};

export async function saveMessage({ blob, to, from, message, template }: NewMessage): Promise<string> {
  const path = `${crypto.randomUUID()}.${blob.type.includes('mp4') ? 'm4a' : 'webm'}`;

  const upload = await supabase.storage
    .from('messages')
    .upload(path, blob, { contentType: blob.type });
  if (upload.error) throw upload.error;

  const id = crypto.randomUUID();
  const insert = await supabase.from('messages').insert({
    id,
    audio_path: path,
    to_name: to.trim() || null,
    from_name: from.trim() || null,
    body: message.trim() || null,
    template: template ?? null,
  });
  if (insert.error) throw insert.error;

  return id;
}

export async function getMessage(id: string) {
  const { data, error } = await supabase.rpc('get_message', { message_id: id });
  if (error) throw error;
  const row = data?.[0];
  if (!row) throw new Error('Message not found');

  return {
    to: row.to_name ?? '',
    from: row.from_name ?? '',
    message: row.body ?? '',
    template: (row.template ?? undefined) as TemplateName | undefined,
    audioUrl: supabase.storage.from('messages').getPublicUrl(row.audio_path).data.publicUrl,
  };
}