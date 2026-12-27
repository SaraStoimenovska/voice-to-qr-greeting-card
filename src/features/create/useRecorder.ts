import { useEffect, useRef, useState } from 'react';
import { RECORDING } from '../../config';

export function useRecorder(maxSeconds = RECORDING.maxSeconds) {
  const recorderRef = useRef<MediaRecorder | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [error, setError] = useState('');

  async function start() {
    setError('');
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError('Allow microphone access, then try again.');
      return;
    }

    const type = RECORDING.mimeTypes
      .find(t => MediaRecorder.isTypeSupported(t));
    const recorder = new MediaRecorder(stream, type ? { mimeType: type } : {});
    recorderRef.current = recorder;

    const chunks: Blob[] = [];
    let timer: number | undefined;
    recorder.ondataavailable = e => chunks.push(e.data);
    recorder.onstop = () => {
      clearTimeout(timer);
      stream.getTracks().forEach(t => t.stop());
      setBlob(new Blob(chunks, { type: recorder.mimeType.split(';')[0] }));
      setIsRecording(false);
    };

    setBlob(null);
    recorder.start();
    setIsRecording(true);
    timer = window.setTimeout(() => recorder.stop(), maxSeconds * 1000);
  }

  function stop() {
    recorderRef.current?.stop();
  }

  function reset() {
    setBlob(null);
    setError('');
  }

  useEffect(() => {
    return () => recorderRef.current?.stream.getTracks().forEach(t => t.stop());
  }, []);

  return { isRecording, blob, error, start, stop, reset };
}