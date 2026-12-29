import { useState } from 'react';
import { useText } from '../../i18n/context';
import type { Theme } from '../../shared/templates';
import { makeVideo, type CardText } from './makeVideo';

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function toMp3(data: ArrayBuffer) {
  // loaded only when someone asks for an MP3
  const { Mp3Encoder } = await import('@breezystack/lamejs');
  const context = new AudioContext();
  const buffer = await context.decodeAudioData(data);
  void context.close();
  // the encoder expects 16-bit integers, one channel is enough for a voice
  const samples = Int16Array.from(buffer.getChannelData(0), s => Math.max(-1, Math.min(1, s)) * 0x7fff);
  const encoder = new Mp3Encoder(1, buffer.sampleRate, 128);
  const parts: Uint8Array<ArrayBuffer>[] = [];
  for (let i = 0; i < samples.length; i += 1152) {
    parts.push(new Uint8Array(encoder.encodeBuffer(samples.subarray(i, i + 1152))));
  }
  parts.push(new Uint8Array(encoder.flush()));
  return new Blob(parts, { type: 'audio/mpeg' });
}

export function AudioDownload({ url, theme, text }: { url: string; theme: Theme; text: CardText }) {
  const { t } = useText();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function download(format: 'mp3' | 'video') {
    setBusy(true);
    setFailed(false);
    // created during the tap, otherwise the browser keeps it muted
    const context = format === 'video' ? new AudioContext() : null;
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      if (format === 'mp3') save(await toMp3(await response.arrayBuffer()), 'voice-message.mp3');
      else {
        const video = await makeVideo(context!, await response.arrayBuffer(), theme, text);
        save(video, `voice-message.${video.type.includes('mp4') ? 'mp4' : 'webm'}`);
      }
    } catch (error) {
      console.error(error);
      setFailed(true);
    } finally {
      void context?.close();
      setBusy(false);
    }
  }

  return (
    <div className="downloads">
      <button className="secondary" disabled={busy} onClick={() => download('mp3')}>{t.download} MP3</button>
      <button className="secondary" disabled={busy} onClick={() => download('video')}>{t.download} MP4</button>
      {busy && <p role="status">{t.saving}</p>}
      {failed && <p role="alert">{t.something_went_wrong}</p>}
    </div>
  );
}
