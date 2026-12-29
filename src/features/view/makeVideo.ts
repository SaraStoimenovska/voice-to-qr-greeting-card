import type { Theme } from '../../shared/templates';

export type CardText = { emoji?: string; headline?: string; to?: string; message?: string; from?: string };

const W = 720, H = 1280, BARS = 40;
const TYPES = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'];

// breaks text into lines that fit, splitting very long words
function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    for (const word of paragraph.split(' ')) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width <= max) { line = next; continue; }
      if (line) lines.push(line);
      line = '';
      for (const char of word) {
        if (ctx.measureText(line + char).width > max) { lines.push(line); line = ''; }
        line += char;
      }
    }
    lines.push(line);
  }
  return lines;
}

function peaks(buffer: AudioBuffer) {
  const samples = buffer.getChannelData(0);
  const size = Math.floor(samples.length / BARS);
  const levels = Array.from({ length: BARS }, (_, i) =>
    Math.sqrt(samples.subarray(i * size, (i + 1) * size).reduce((sum, s) => sum + s * s, 0) / size));
  const max = Math.max(...levels) || 1;
  return levels.map(level => level / max);
}

function draw(ctx: CanvasRenderingContext2D, theme: Theme, text: CardText, bars: number[], progress: number) {
  const [width, style, color] = theme.border.split(' ');
  ctx.fillStyle = theme.page;
  ctx.fillRect(0, 0, W, H);

  // measure the rows first, so the card can be centred
  const rows: { value: string; font: string; height: number }[] = [];
  const add = (value: string | undefined, size: number, weight = 400) => {
    if (!value) return;
    const font = `${weight} ${size}px system-ui, sans-serif`;
    ctx.font = font;
    wrap(ctx, value, 540).forEach(line => rows.push({ value: line, font, height: size * 1.5 }));
  };
  add(text.emoji, 110);
  add(text.headline, 48, 700);
  add(text.to, 34);
  add(text.message, 32);
  const above = rows.length;
  add(text.from, 34);

  const waveHeight = 200;
  const height = rows.reduce((sum, row) => sum + row.height, waveHeight + 96);
  let y = Math.max(20, (H - height) / 2);

  ctx.beginPath();
  ctx.roundRect(48, y, W - 96, height, 24);
  ctx.fillStyle = theme.card;
  ctx.fill();
  const line = parseInt(width, 10) * 2;
  ctx.lineWidth = line;
  ctx.strokeStyle = color;
  ctx.setLineDash(style === 'dashed' ? [line * 3, line * 2] : style === 'dotted' ? [line, line] : []);
  ctx.stroke();
  ctx.setLineDash([]);
  y += 48;

  const wave = () => {
    bars.forEach((level, i) => {
      const h = Math.max(8, level * 130);
      ctx.fillStyle = i / BARS < progress ? theme.accent : theme.ink;
      ctx.fillRect(100 + i * 13, y + (waveHeight - h) / 2, 8, h);
    });
    y += waveHeight;
  };

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  rows.forEach((row, i) => {
    if (i === above) wave();
    ctx.font = row.font;
    ctx.fillStyle = theme.ink;
    ctx.fillText(row.value, W / 2, y + row.height / 2);
    y += row.height;
  });
  if (above === rows.length) wave();
}

// Plays the audio once and records it together with the drawing, so it takes as long as the message
export async function makeVideo(context: AudioContext, data: ArrayBuffer, theme: Theme, text: CardText) {
  const buffer = await context.decodeAudioData(data);
  const bars = peaks(buffer);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, theme, text, bars, 0);

  const output = context.createMediaStreamDestination();
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(output);

  const stream = new MediaStream([...canvas.captureStream(30).getVideoTracks(), ...output.stream.getAudioTracks()]);
  const mimeType = TYPES.find(type => MediaRecorder.isTypeSupported(type));
  const recorder = new MediaRecorder(stream, { mimeType });
  const chunks: Blob[] = [];
  recorder.ondataavailable = e => chunks.push(e.data);
  const stopped = new Promise(resolve => { recorder.onstop = resolve; });

  recorder.start();
  const started = context.currentTime;
  source.start();
  let frame = 0;
  const tick = () => {
    draw(ctx, theme, text, bars, (context.currentTime - started) / buffer.duration);
    frame = requestAnimationFrame(tick);
  };
  tick();
  source.onended = () => recorder.stop();
  await stopped;
  cancelAnimationFrame(frame);
  stream.getTracks().forEach(track => track.stop());
  return new Blob(chunks, { type: recorder.mimeType.split(';')[0] });
}
