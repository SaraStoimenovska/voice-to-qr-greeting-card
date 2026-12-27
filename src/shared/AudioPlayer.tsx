import { useEffect, useRef, useState } from 'react';
import { WAVEFORM } from '../config';
import { useText } from '../i18n/context';

const BARS = WAVEFORM.bars;

// Loudness (RMS) of each slice, scaled so the loudest bar is 1
async function analyse(url: string) {
  const data = await (await fetch(url)).arrayBuffer();
  const context = new AudioContext();
  const buffer = await context.decodeAudioData(data);
  void context.close();
  const samples = buffer.getChannelData(0);
  const size = Math.floor(samples.length / BARS);
  const levels = Array.from({ length: BARS }, (_, i) => {
    let sum = 0;
    for (let j = i * size; j < (i + 1) * size; j++) sum += samples[j] ** 2;
    return Math.sqrt(sum / size);
  });
  const max = Math.max(...levels) || 1;
  return { peaks: levels.map(level => level / max), duration: buffer.duration };
}

export function AudioPlayer({ source }: { source: Blob | string }) {
  const { t } = useText();
  const audioRef = useRef<HTMLAudioElement>(null);
  const [wave, setWave] = useState({ peaks: Array<number>(BARS).fill(0), duration: 0 });
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const url = typeof source === 'string' ? source : URL.createObjectURL(source);
    let cancelled = false;
    audioRef.current!.src = url;
    analyse(url).then(result => { if (!cancelled) setWave(result); }).catch(console.error);
    return () => {
      cancelled = true;
      if (typeof source !== 'string') URL.revokeObjectURL(url);
    };
  }, [source]);

  function toggle() {
    const audio = audioRef.current!;
    if (audio.paused) audio.play().catch(console.error);
    else audio.pause();
  }

  const progress = wave.duration ? time / wave.duration : 0;

  return (
    <div className="player">
      <audio
        ref={audioRef}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setTime(0)}
        onTimeUpdate={e => setTime(e.currentTarget.currentTime)}
      />
      <div className="bars" aria-hidden="true">
        {wave.peaks.map((peak, i) => (
          <span key={i} className={i / BARS < progress ? 'played' : ''} style={{ height: `${Math.max(8, peak * 100)}%` }} />
        ))}
      </div>
      <button type="button" className="play" onClick={toggle} aria-label={playing ? t.pause_message : t.play_message}>
        {playing ? '❚❚' : '▶'}
      </button>
    </div>
  );
}
