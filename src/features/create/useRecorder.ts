import { useEffect, useRef, useState } from 'react';
import { RECORDING } from '../../config';

export function useRecorder(maxSeconds = RECORDING.maxSeconds) {
  const recorderRef = useRef<MediaRecorder | null>(null);
  const startingRef = useRef(false);
  const [isRecording, setIsRecording] = useState(false);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<'allow_microphone' | ''>('');

  async function start() {
    // a ref changes immediately, so a second click sees it before any re-render
    if (startingRef.current || recorderRef.current?.state === 'recording') return;
    startingRef.current = true;
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = RECORDING.mimeTypes.find(t => MediaRecorder.isTypeSupported(t));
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
    } catch {
      setError('allow_microphone');
    } finally {
      startingRef.current = false;
    }
  }

  function stop() {
    recorderRef.current?.stop();
  }

  function reset() {
    setBlob(null);
    setError('');
  }

  useEffect(() => () => recorderRef.current?.stream.getTracks().forEach(t => t.stop()), []);

  return { isRecording, blob, error, start, stop, reset };
}
