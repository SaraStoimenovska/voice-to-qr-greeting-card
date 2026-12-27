import { useEffect, useState } from 'react';
import { RECORDING } from '../../config';

const format = (s: number) => `0:${String(s).padStart(2, '0')}`;

export function RecordingTimer({ max = RECORDING.maxSeconds }: { max?: number }) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const started = Date.now();
    const interval = setInterval(
      () => setSeconds(Math.min(max, Math.floor((Date.now() - started) / 1000))),
      250,
    );
    return () => clearInterval(interval);
  }, [max]);

  return <p className="timer">{format(seconds)} / {format(max)}</p>;
}